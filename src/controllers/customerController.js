import pool from "../config/database.js";
import { generateAutoCode } from "../utils/generateAutoCode.js";

export default {
  getAll: async (req, res, next) => {
    try {
      // pagination
      const page = req.query.page || 1;
      const limit = req.query.limit || 10;
      const offset = (page - 1) * limit;
      const [totalRows] = await pool.execute(
        "SELECT COUNT(*) as total FROM customer"
      );
      const totalData = totalRows[0].total;
      const totalPage = Math.ceil(totalData / limit);

      const query =
        "SELECT id, customer_code, name, alamat FROM customer ORDER BY id DESC LIMIT ? OFFSET ?";
      const [rows] = await pool.execute(query, [String(limit), String(offset)]);
      if (rows.length === 0)
        return res
          .status(404)
          .json({ success: true, message: "Data Belum ada !" });
      return res.status(200).json({
        success: true,
        meta: {
          currentPage: page,
          limit: limit,
          totalData: totalData,
          totalPage: totalPage,
        },
        data: { rows },
      });
    } catch (error) {
      next(error);
    }
  },
  getById: async (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const query =
        "SELECT id, customer_code, name, alamat, created_at, updated_at FROM customer WHERE id = ?";
      const [rows] = await pool.execute(query, [id]);
      if (rows.length === 0)
        return res.status(404).json({ message: "Data Tidak ditemukan" });
      return res.status(200).json({ success: true, data:{rows} });
    } catch (error) {
      next(error);
    }
  },
  create: async (req, res, next) => {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const { name, alamat } = req.body;
      const [customersCode] = await conn.execute("SELECT customer_code FROM customer ORDER BY id DESC LIMIT 1 FOR UPDATE");
      let lastCode = customersCode.length > 0 ? customersCode[0].customer_code : null;
      const newCustomerCode = generateAutoCode(lastCode, "CUST", 3);
      console.log(lastCode);
      await conn.execute("INSERT INTO customer(customer_code, name, alamat) VALUES(?,?,?) ", [
        newCustomerCode,
        name,
        alamat,
      ]);
      await conn.commit();
      return res.status(201).json({
        success: true,
        message: "data Ditambahkan",
        data: { customer_code: newCustomerCode, name: name, alamat: alamat },
      });
    } catch (error) {
      await conn.rollback();
      next(error);
    } finally {
      conn.release();
    }
  },
  update: async (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const {name, alamat} = req.body;
      const [result] = await pool.execute("UPDATE customer SET name=?, alamat=? WHERE id = ?", [name, alamat, id]);
      if(result.affectedRows ===  0) return res.status(404).json({message: "Data tidak ditemukan"});
      return res.status(200).json({success: true, message: "Data telah diupdate", data: {name: name, alamat: alamat}});
    } catch (error) {
      next(error)
    }
  },
  remove: async (req, res,next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const [result] = await pool.execute("DELETE FROM customer WHERE id = ?", [id]);
      if(result.affectedRows ===  0) return res.status(404).json({message: "Data tidak ditemukan"});
      return res.status(204).send();
    } catch (error) {
      next(error)
    }
  }
};
