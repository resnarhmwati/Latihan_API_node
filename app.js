const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const bodyParser = require("body-parser");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const app = express();
app.use(cors());
app.use(bodyParser.json());

// koneksi DB
const db = mysql.createPool({
  host: "mysql",
  user: "root",
  password: "root",
  database: "db_sekolah",
});
const SECRET_KEY = "secret123";
// ================= REGISTER =================
app.post("/register", async (req, res) => {
  const { email, password } = req.body;

  const hashedPassword = await bcrypt.hash(password, 10);

  db.query(
    "INSERT INTO users (email, password) VALUES (?, ?)",
    [email, hashedPassword],
    (err) => {
      if (err) {
        return res.status(500).json({ message: "Email sudah dipakai" });
      }
      res.json({ message: "Register berhasil!" });
    }
  );
});

app.post("/login", (req, res) => {
  const { email, password } = req.body;

  db.query(
    "SELECT * FROM users WHERE email = ?",
    [email],
    async (err, results) => {
      if (err) return res.status(500).send(err);

      // kalau user ga ada
      if (results.length === 0) {
        return res.status(401).json({ message: "User tidak ditemukan" });
      }

      const user = results[0];

      // cek password
      const isMatch = await bcrypt.compare(password, user.password);

      if (!isMatch) {
        return res.status(401).json({ message: "Password salah" });
      }

      // bikin token
      const token = jwt.sign(
        { id: user.id, email: user.email },
        SECRET_KEY,
        { expiresIn: "1h" }
      );

      res.json({ token });
    }
  );
});

function verifyToken(req, res, next) {
  const bearer = req.headers["authorization"];

  if (!bearer) {
    return res.status(403).json({ message: "Token tidak ada" });
  }

  const token = bearer.split(" ")[1];

  jwt.verify(token, SECRET_KEY, (err, decoded) => {
    if (err) {
      return res.status(403).json({ message: "Token tidak valid" });
    }

    req.user = decoded;
    next();
  });
}

// ================= CEK DB =================
db.getConnection((err, conn) => {
  if (err) {
    console.log("MySQL belum siap...");
  } else {
    console.log("MySQL terkoneksi!");
    conn.release();
  }
});

// ================= CRUD SISWA =================
app.get("/siswa",verifyToken, (req, res) => {
  db.query("SELECT * FROM siswa", (err, results) => {
    if (err) return res.status(500).send(err);
    res.json(results);
  });
});

app.post("/siswa", (req, res) => {
  const { nama, kelas, nis } = req.body;

  db.query(
    "INSERT INTO siswa (nama, kelas, nis) VALUES (?, ?, ?)",
    [nama, kelas, nis],
    (err, result) => {
      if (err) return res.status(500).send(err);
      res.json({ message: "Data masuk!", id: result.insertId });
    }
  );
});

app.delete("/siswa/:id", verifyToken, (req, res) => {
  db.query("DELETE FROM siswa WHERE id = ?", [req.params.id], (err) => {
    if (err) return res.status(500).send(err);
    res.json({ message: "Data dihapus!" });
  });
});

app.put("/siswa/:id",verifyToken, (req, res) => {
  const { nama, kelas, nis } = req.body;
  const { id } = req.params;

  db.query(
    "UPDATE siswa SET nama=?, kelas=?, nis=? WHERE id=?",
    [nama, kelas, nis, id],
    (err) => {
      if (err) return res.status(500).send(err);
      res.json({ message: "Data diupdate!" });
    }
  );
});

// ================= GURU AUTH =================
app.post("/guru/register", async (req, res) => {
  const { nama, nip, email, password } = req.body;
  const hashed = await bcrypt.hash(password, 10);

  db.query(
    "INSERT INTO guru (nama, nip, email, password) VALUES (?, ?, ?, ?)",
    [nama, nip, email, hashed],
    (err) => {
      if (err) return res.status(500).json({ message: "Gagal register guru" });
      res.json({ message: "Guru berhasil didaftarkan!" });
    }
  );
});

app.post("/guru/login", (req, res) => {
  const { email, password } = req.body;

  db.query(
    "SELECT * FROM guru WHERE email = ?",
    [email],
    async (err, results) => {
      if (err) return res.status(500).send(err);
      if (results.length === 0)
        return res.status(401).json({ message: "Guru tidak ditemukan" });

      const guru = results[0];
      const isMatch = await bcrypt.compare(password, guru.password);
      if (!isMatch)
        return res.status(401).json({ message: "Password salah" });

      const token = jwt.sign(
        { id: guru.id_guru, nama: guru.nama, role: "guru" },
        SECRET_KEY,
        { expiresIn: "1h" }
      );

      res.json({ token, nama: guru.nama });
    }
  );
});

// ================= CATATAN SISWA =================
app.post("/catatan", verifyToken, (req, res) => {
  const { id_siswa, id_jenis, keterangan, tanggal } = req.body;
  const id_guru = req.user.id;

  db.query(
    "INSERT INTO catatan_siswa (id_guru, id_siswa, id_jenis, tanggal, keterangan) VALUES (?, ?, ?, ?, ?)",
    [id_guru, id_siswa, id_jenis, tanggal, keterangan],
    (err, result) => {
      if (err) return res.status(500).send(err);
      res.json({ message: "Catatan berhasil disimpan!", id: result.insertId });
    }
  );
});

app.get("/catatan", verifyToken, (req, res) => {
  const sql = `
    SELECT cs.id_catatan, s.nama AS nama_siswa, s.kelas,
           jc.nama AS jenis, jc.tipe, jc.poin,
           cs.tanggal, cs.keterangan, g.nama AS nama_guru
    FROM catatan_siswa cs
    JOIN siswa s ON cs.id_siswa = s.id
    JOIN jenis_catatan jc ON cs.id_jenis = jc.id_jenis
    JOIN guru g ON cs.id_guru = g.id_guru
    ORDER BY cs.tanggal DESC
  `;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).send(err);
    res.json(results);
  });
});

// ================= JENIS CATATAN =================
app.get("/jenis_catatan/:tipe", verifyToken, (req, res) => {
  const { tipe } = req.params;

  const sql = "SELECT * FROM jenis_catatan WHERE tipe = ?";
  db.query(sql, [tipe], (err, results) => {
    if (err) return res.status(500).send(err);
    res.json(results);
  });
});

// ================= START SERVER =================
app.listen(3000, () => {
  console.log("Server jalan di port 3000");
});