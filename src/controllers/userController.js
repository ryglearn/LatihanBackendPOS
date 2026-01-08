import { success } from "zod";
import pool from "../config/database.js";
import { generateAutoCode } from "../utils/generateAutoCode.js";

export default {
  getAll: async (req, res, next) => {
    try {
      // 1. Ambil input dari query string dan validasi (Data Validation)
      // Kita pastikan nilainya adalah angka murni [cite: 2026-01-01]
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;

      // Rumus Offset: (Halaman - 1) * Limit
      const offset = (page - 1) * limit;

      // 2. Hitung total data untuk metadata (Scalability: pakai COUNT)
      const [totalRows] = await pool.execute(
        "SELECT COUNT(*) as total FROM user"
      );
      const totalData = totalRows[0].total;
      const totalPage = Math.ceil(totalData / limit);

      // 3. Query ambil data dengan LIMIT dan OFFSET
      // Gunakan String() atau Number() agar mysql2 tidak protes "Incorrect arguments"
      const query = `
            SELECT id, user_code, name, email, created_at 
            FROM user 
            ORDER BY id DESC 
            LIMIT ? OFFSET ?
        `;

      const [rows] = await pool.execute(query, [String(limit), String(offset)]);

      // 4. Response Professional Flow [cite: 2026-01-01]
      return res.status(200).json({
        status: "success",
        meta: {
          currentPage: page,
          limit: limit,
          totalData: totalData,
          totalPage: totalPage,
        },
        data: rows,
      });
    } catch (error) {
      // Melempar error ke middleware error handler
      next(error);
    }
  },
  getById: async (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const query =
        "SELECT id, user_code, name, email, created_at, updated_at FROM user WHERE id = ? ";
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
      const { name, email, password } = req.body;
      const [rows] = await conn.execute(
        "SELECT user_code FROM user ORDER BY id DESC"
      );
      const lastCode = rows.length > 0 ? rows[0].user_code : null;
      const newUserCode = generateAutoCode(lastCode, "USR", 3);

      await conn.execute(
        "INSERT INTO user(user_code, name, email, password) VALUES (?,?,?,?)",
        [newUserCode, name, email, password]
      );
      await conn.commit();

      return res.status(201).json({
        message: "Data telah ditambahkan !",
        data: { user_id: newUserCode, name, email },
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
      const {name, email, password} =req.body;
      const query = "UPDATE user SET name= ?, email= ?, password= ? WHERE id = ? ";
      const [result] = await pool.execute(query, [name,email,password, id]);
      if(result.affectedRows === 0){
        return res.status(404).json({message: "Data tidak ditemukan !"});
      }
      return res.status(200).json({success: true , message: "Data ditUpdate", data:{name: name, email: email}});
    } catch (error) {
      next(error)
    }
  },
  remove: async (req, res, next) => {
    try {
      const id = parseInt(req.params.id, 10);
      const query = "DELETE FROM user WHERE id = ?";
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
