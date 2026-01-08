  import pool from "../config/database.js";
  import { generateAutoCode } from "../utils/generateAutoCode.js";

  export default {
    getAll: async (req, res, next) => {
      try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const search = req.query.query || "";
        
        let countQuery = "SELECT COUNT(*) as total FROM product";
        let countParams = [];

        if(search){
          countQuery += " WHERE name LIKE ? OR product_code LIKE ?";
          countParams.push(`%${search}%`,`%${search}%`)
        }
        const [totalRows] = await pool.execute(countQuery, countParams);
        const totalData = totalRows[0].total;
        const totalPage = Math.ceil(totalData / limit);

        let query = "SELECT id, product_code, name, price, stock, created_at, updated_at FROM product";
        let params = [];

        if(search){
          query += " WHERE name LIKE ? OR product_code LIKE ? "
          params.push(`%${search}%`,`%${search}%` );
        }

        query += " ORDER BY id DESC LIMIT ? OFFSET ?";
        params.push(String(limit), String(offset))

        const [rows] = await pool.execute(query, params);
        return res.status(200).json({success: true, meta:{current_page:page, limit: limit, total_data: totalData, total_page: totalPage}, data:rows})

      } catch (error) {
        next(error)
      }
    },
    getById: async (req, res, next) => {
      try {
        const id = parseInt(req.params.id, 10);
        const query =
          "SELECT id, product_code, name, price, stock, created_at, updated_at FROM product WHERE id = ? ";
        const [rows] = await pool.execute(query, [id]);
        if (rows.length === 0)
          return res.status(404).json({ message: "Data tidak ditemukkan !" });
        return res.status(200).json(rows[0]);
      } catch (error) {
        next(error);
      }
    },
    create: async (req, res, next) => {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const { name, price, stock } = req.body;
        const [rows] = await conn.execute(
          "SELECT product_code FROM product ORDER BY id DESC"
        );
        const lastCode = rows.length > 0 ? rows[0].product_code : null;
        const newProductCode = generateAutoCode(lastCode, "PROD", 3);

        await conn.execute(
          "INSERT INTO product(product_code, name, price, stock) VALUES (?,?,?,?)",
          [newProductCode, name, price, stock]
        );
        await conn.commit();

        return res.status(201).json({
          message: "Data telah ditambahkan !",
          data: { product_code: newProductCode, price, stock },
        });
      } catch (error) {
        await conn.rollback();
        next(error);
      } finally {
        conn.release();
      }
    },
    update: async (req,res,next) => {
      try {
        const id = parseInt(req.params.id, 10);
        const {name, price, stock} =req.body;
        const query = "UPDATE product SET name= ?, price=?, stock=? WHERE id = ? ";
        const [result] = await pool.execute(query, [name, price, stock, id]);
        if(result.affectedRows === 0){
          return res.status(404).json({message: "Data tidak ditemukan !"});
        }
        return res.status(200).json({success: true , message: "Data ditUpdate", data:{name: name, price: price, stock: stock}});
      } catch (error) {
        next(error)
      }
    },
    remove: async (req, res, next) => {
      try {
        const id = parseInt(req.params.id, 10);
        const query = "DELETE FROM product WHERE id = ?";
        const [result] = await pool.execute(query, [id]);
        if(result.affectedRows === 0){
          return res.status(404).json({message: "Data tidak ditemukan !"});
        }
        return res.status(204).send();
      } catch (error) {
        next(error)
      }
    }
  };
