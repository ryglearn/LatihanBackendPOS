import dotenv from 'dotenv/config';
import pool from '../../config/database.js'
import { generateAutoCode } from '../../utils/generateAutoCode.js'

export const seedCustomer = async () => {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        console.log("seeding customer table ---")

        const [customersCode] = await conn.execute("SELECT customer_code FROM customer ORDER BY id DESC LIMIT 1 FOR UPDATE");
        let lastCode = customersCode.length > 0 ? customersCode[0].customer_code : null;

        for(let i = 1; i <= 50; i++){
            const newCustCode = generateAutoCode(lastCode, "CUST", 3);
            await conn.execute("INSERT INTO customer(customer_code, name, alamat) VALUES(?,?,?)", [newCustCode, `nama${i}`, `BumiCabang${i}`]);

            lastCode =  newCustCode;
        };
        await conn.commit();
        console.log("success seeding customer table ---")
    } catch (error) {
        await conn.rollback();
        console.error(error)
    
    } finally{
        conn.release();
        await pool.end();
        process.exit();
    }
}
console.log("cwd:", process.cwd());
console.log("DB_PASSWORD:", process.env.DB_PASSWORD);
seedCustomer()

