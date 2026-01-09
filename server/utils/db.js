//import mysql from 'mysql2/promise';
import oracledb from 'oracledb'

let pool;

//oracle 설정
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT

/*
export const getDbPool = () => {
  if (!pool) { //접속 정보가 없으면...
    pool = mysql.createPool({
      host: 'localhost',
      user: 'webmaster',
      password: '12345',
      database: 'webdev',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
  }
  */
  export const getDbPool = async () => {
  if (!pool) { //접속 정보가 없으면...
    pool = await oracledb.createPool({
      user: 'webmaster',
      password: '12345',
      connectionString: 'localhost:1521/webpdb',
      poolMin: 2,
      poolIncrement: 2,
      poolTimeout: 60
    });
  } 
  return pool;
};
