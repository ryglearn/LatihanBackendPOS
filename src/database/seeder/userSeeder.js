import dotenv from 'dotenv/config';
import pool from '../../config/database.js';
import { generateAutoCode } from '../../utils/generateAutoCode.js';

const seedUsers = async () => {
    // Ambil koneksi dari pool untuk Transaction (Atomic Update)
    const conn = await pool.getConnection();
    
    try {
        await conn.beginTransaction(); // Memulai transaksi
        console.log("Memulai proses seeding...");

        // 1. Ambil kode terakhir dari DB agar tidak Duplicate Entry
        const [rows] = await conn.execute("SELECT user_code FROM user ORDER BY id DESC LIMIT 1");
        let lastCode = rows.length > 0 ? rows[0].user_code : null;

        for (let i = 1; i <= 50; i++) {
            const nextCode = generateAutoCode(lastCode, "USR", 3);
            
            await conn.execute(
                "INSERT INTO user(user_code, name, email, password) VALUES(?,?,?,?)",
                [nextCode, `user ${i}`, `email${i}@gmail.com`, "password"]
            );
            
            // Update lastCode untuk iterasi berikutnya dalam loop
            lastCode = nextCode;
        }

        await conn.commit(); // Simpan semua perubahan jika sukses
        console.log("--- 50 data berhasil ditambahkan tanpa duplikasi ---");

    } catch (error) {
        await conn.rollback(); // Batalkan semua jika ada satu saja yang gagal (Atomic)
        console.error("Gagal menjalankan seeder:", error.message);
    } finally {
        conn.release(); // Kembalikan koneksi ke pool
        await pool.end();
        process.exit();
    }
};

seedUsers();