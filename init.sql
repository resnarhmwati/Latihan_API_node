CREATE DATABASE IF NOT EXISTS db_sekolah;
USE db_sekolah;

CREATE TABLE IF NOT EXISTS siswa (
 id INT AUTO_INCREMENT PRIMARY KEY,
 nama VARCHAR(100) NOT NULL,
 kelas VARCHAR(50) NOT NULL,
 nis VARCHAR(20) UNIQUE NOT NULL
);

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(100) UNIQUE,
  password VARCHAR(255)
);

CREATE TABLE jenis_catatan (
id_jenis INT AUTO_INCREMENT PRIMARY KEY,
nama VARCHAR(100) NOT NULL,
deskripsi TEXT NOT NULL,
tipe ENUM('pelanggaran','prestasi') NOT NULL,
poin INT NOT NULL
);

CREATE TABLE guru (
id_guru INT AUTO_INCREMENT PRIMARY KEY,
nama VARCHAR(100) NOT NULL,
nip VARCHAR(30) UNIQUE,
email VARCHAR(100),
password VARCHAR(255) NOT NULL
);

CREATE TABLE catatan_siswa (
id_catatan INT AUTO_INCREMENT PRIMARY KEY,
id_guru INT,
id_siswa INT,
id_jenis INT,
tanggal DATE NOT NULL,
keterangan TEXT,
FOREIGN KEY (id_siswa) REFERENCES siswa(id),
FOREIGN KEY (id_jenis) REFERENCES jenis_catatan(id_jenis)
);