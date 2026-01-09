import oracledb from 'oracledb';

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

export default defineEventHandler(async (event) => {
  let connection;
  
  try {
    const id = event.context.params.id;
    const pool = await getDbPool();
    connection = await pool.getConnection();
    
    // 조회수 증가
    await connection.execute(
      'UPDATE tbl_board SET hitno = hitno + 1 WHERE bno = :id',
      { id: id },
      { autoCommit: true }
    );
    
    // 게시물 조회
    const result = await connection.execute(
      'SELECT bno, userid, writer, title, content, hitno, regDate FROM tbl_board WHERE bno = :id',
      { id: id }
    );
    
    if (result.rows.length === 0) {
      return {
        success: false,
        error: '게시물을 찾을 수 없습니다.'
      };
    }
    
    const row = result.rows[0];
    
    // 이전 게시물
    const prevResult = await connection.execute(
      `SELECT bno, title FROM tbl_board 
       WHERE bno < :id 
       ORDER BY bno DESC 
       FETCH FIRST 1 ROWS ONLY`,
      { id: id }
    );
    
    // 다음 게시물
    const nextResult = await connection.execute(
      `SELECT bno, title FROM tbl_board 
       WHERE bno > :id 
       ORDER BY bno ASC 
       FETCH FIRST 1 ROWS ONLY`,
      { id: id }
    );
    
    return {
      success: true,
      data: {
        bno: row.BNO,
        userid: row.USERID,
        writer: row.WRITER,
        title: row.TITLE,
        content: row.CONTENT,
        hitno: row.HITNO,
        regDate: row.REGDATE
      },
      prev: prevResult.rows.length > 0 ? {
        bno: prevResult.rows[0].BNO,
        title: prevResult.rows[0].TITLE
      } : null,
      next: nextResult.rows.length > 0 ? {
        bno: nextResult.rows[0].BNO,
        title: nextResult.rows[0].TITLE
      } : null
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