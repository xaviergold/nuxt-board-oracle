import oracledb from 'oracledb';
import { getDbPool } from '../../utils/db';

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

export default defineEventHandler(async (event) => {
  let connection;
  
  try {
    const body = await readBody(event);
    const user = event.context.user;
    
    if (!body.title || !body.content) {
      return {
        success: false,
        error: '제목과 내용을 입력해주세요.'
      };
    }
    
    const pool = await getDbPool();
    connection = await pool.getConnection();
    
    // 게시물 등록
    const result = await connection.execute(
      `INSERT INTO tbl_board (bno, userid, writer, title, content, hitno, regDate) 
      VALUES (tbl_board_seq.NEXTVAL, :userid, :writer, :title, :content, 0, SYSDATE)`,
    {
     userid: user.userid,
     writer: user.name,
     title: body.title,
     content: body.content
    },
      { autoCommit: true }
    );
    
    return {
      success: true,
      message: '게시물이 등록되었습니다.',      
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