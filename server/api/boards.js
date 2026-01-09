import oracledb from 'oracledb';
//import { getDbPool } from '../utils/db';

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

export default defineEventHandler(async (event) => {
  let connection;
  
  try {
    const query = getQuery(event);
    const page = parseInt(query.page) || 1;
    const limit = parseInt(query.limit) || 10;
    const startRow = (page - 1) * limit + 1;  // 추가!
    const endRow = page * limit;
    
    const pool = await getDbPool();  // await 추가!
    connection = await pool.getConnection();
    
    // 전체 게시글 수 조회
    const countResult = await connection.execute(
      'SELECT COUNT(*) as TOTAL FROM tbl_board'
    );
    const totalCount = countResult.rows[0].TOTAL;  // rows, TOTAL 대문자
    
    // 페이지별 데이터 조회
    const result = await connection.execute(
      `SELECT * FROM (
        SELECT 
          a.*,
          ROW_NUMBER() OVER (ORDER BY bno DESC) as RN,
          :totalCount - ROW_NUMBER() OVER (ORDER BY bno DESC) + 1 as ROWNUM_CALC
        FROM (
          SELECT bno, userid, writer, title, hitno, regDate
          FROM tbl_board
        ) a
      )
      WHERE RN BETWEEN :startRow AND :endRow`,
      {
        totalCount: totalCount,
        startRow: startRow,
        endRow: endRow
      }
    );

    // 대문자 출력을 소문자로 전환
    const rows = result.rows.map(row => ({
      bno: row.BNO,
      userid: row.USERID,
      writer: row.WRITER,
      title: row.TITLE,
      hitno: row.HITNO,
      regDate: row.REGDATE,
      rownum: row.ROWNUM_CALC
    }));
    
    return {
      success: true,
      data: rows,
      pagination: {
        currentPage: page,
        totalCount: totalCount,
        totalPages: Math.ceil(totalCount / limit),
        limit: limit
      }
    };
  } catch (error) {
    console.error('Database error:', error);
    return {
      success: false,
      error: error.message
    };
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        console.error('Error closing connection:', err);
      }
    }
  }
});