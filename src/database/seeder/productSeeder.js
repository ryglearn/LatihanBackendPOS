import dotenv from "dotenv/config";
import pool from "../../config/database.js";
import { generateAutoCode } from "../../utils/generateAutoCode.js";

(async () => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    console.log("---Seeding Database ---");
    const [rows] = await conn.execute(
      "SELECT product_code FROM product ORDER BY id DESC LIMIT 1 FOR UPDATE"
    );
    let lastCode = rows.length > 0 ? rows[0].product_code : null;
    console.log(lastCode);

    for (let i = 1; i <= 50; i++) {
      const newProductCode = generateAutoCode(lastCode, "PROD", 3);

      await conn.execute(
        "INSERT INTO product(product_code, name, price, stock) VALUES(?,?,?,?)",
        [newProductCode, `Product${i}`, `${i}000`, 100]
      );
      lastCode = newProductCode;
    }
    await conn.commit();
    console.log("berhasil seeding Database");
  } catch (error) {
    await conn.rollback();
    console.error(error);
  } finally {
    conn.release();
  }
})();
