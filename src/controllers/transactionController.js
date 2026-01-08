import pool from "../config/database.js";
import { generateAutoCode } from "../utils/generateAutoCode.js";

export default {
  getAll: async (req, res, next) => {
    try {
      const page = parseInt(req.query.page, 10) || 1;
      const limit = parseInt(req.query.limit, 10) || 10;
      const offset = (page - 1) * limit;
      const search = req.query.search || "";

      let countQuery = "SELECT COUNT(*) as total FROM transaction t";
      let countParams = [];

      if (search) {
        countQuery += " WHERE t.transaction_code LIKE ? ";
        countParams.push(`%${search}%`);
      }

      const [countRows] = await pool.execute(countQuery, countParams);
      const totalData = countRows[0].total;
      const totalPage = Math.ceil(totalData / limit);

      let mainQuery =
        "SELECT t.*, u.name as `CASHIER`, c.name as `CUSTOMERS` FROM transaction t JOIN user u ON t.user_id = u.id JOIN customer c ON t.customer_id = c.id  ";
      let mainParams = [];

      if (search) {
        mainQuery += "t.transaction_code LIKE ? ";
        mainParams.push(`%${search}%`);
      }

      mainQuery += " ORDER BY t.id DESC  LIMIT ? OFFSET ?";
      mainParams.push(String(limit), String(offset));

      const [rows] = await pool.execute(mainQuery, mainParams);
      return res.status(200).json({
        success: true,
        meta: {
          current_page: page,
          offset: offset,
          limit: limit,
          total_data: totalData,
          total_page: totalPage,
        },
        data: rows,
      });
    } catch (error) {
      next(error);
    }
  },

  getById: async (req, res, next) => {
    const id = parseInt(req.params.id, 10);
    const query =
      "SELECT t.*, u.name as `CASHIER`, c.name as `CUSTOMERS` FROM transaction t JOIN user u ON t.user_id = u.id JOIN customer c ON t.customer_id = c.id  WHERE t.id = ? ";
    const params = [id];
    const [rows] = await pool.execute(query, params);
    if (rows.length === 0)
      return res.status(404).json({ message: "Data Tidak ditemukan" });
    return res.status(200).json({ success: true, data: rows });
  },

  create: async (req, res, next) => {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const { user_id, customer_id, items } = req.body;
      if (!user_id || !customer_id || !items?.length) {
        return res.status(400).json({ message: "Data tidak lengkap" });
      }

      const [trxCode] = await conn.execute(
        "SELECT transaction_code FROM transaction ORDER BY id DESC LIMIT 1 FOR UPDATE"
      );
      const lastCode = trxCode.length ? trxCode[0].transaction_code : null;
      const newTrxCode = generateAutoCode(lastCode, "INVOICE", 3);

      const [trxHeader] = await conn.execute(
        "INSERT INTO transaction(transaction_code, user_id, customer_id) VALUES (?,?,?)",
        [newTrxCode, user_id, customer_id]
      );

      const transactionId = trxHeader.insertId;

      for (const item of items) {
        const { product_id, qty } = item;

        const [products] = await conn.execute(
          "SELECT price, stock FROM product WHERE id = ?",
          [product_id]
        );

        if (products.length === 0)
          throw new Error(`Produk ${product_id} tidak ada`);

        const product = products[0];

        if (product.stock < qty) throw new Error(`Stock tidak cukup`);

        await conn.execute(
          "INSERT INTO item_transaction(transaction_id, product_id, price, qty) VALUES (?,?,?,?)",
          [transactionId, product_id, product.price, qty]
        );

        await conn.execute(
          "UPDATE product SET stock = stock - ? WHERE id = ?",
          [qty, product_id]
        );
      }

      await conn.commit();

      res.status(201).json({
        success: true,
        transaction_code: newTrxCode,
      });
    } catch (error) {
      await conn.rollback();
      next(error);
    } finally {
      conn.release();
    }
  },

  remove: async (req, res, next) => {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const id = parseInt(req.params.id, 10);

      // cek transaksi
      const [trx] = await conn.execute(
        "SELECT id FROM transaction WHERE id = ?",
        [id]
      );

      if (trx.length === 0) {
        return res.status(404).json({ message: "Transaksi tidak ditemukan" });
      }

      // ambil detail item transaksi
      const [items] = await conn.execute(
        "SELECT product_id, qty FROM item_transaction WHERE transaction_id = ?",
        [id]
      );

      // balikin stock
      for (const item of items) {
        const { product_id, qty } = item;

        await conn.execute(
          "UPDATE product SET stock = stock + ? WHERE id = ?",
          [qty, product_id]
        );
      }

      // hapus detail
      await conn.execute(
        "DELETE FROM item_transaction WHERE transaction_id = ?",
        [id]
      );

      // hapus header
      await conn.execute("DELETE FROM transaction WHERE id = ?", [id]);

      await conn.commit();

      return res.status(200).json({
        success: true,
        message: "Transaksi berhasil dihapus",
      });
    } catch (error) {
      await conn.rollback();
      next(error);
    } finally {
      conn.release();
    }
  },
};
