import oracledb from 'oracledb';
import { getDbPool } from '../../utils/db';
import { verifyToken } from '../../utils/jwt';

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

export default defineEventHandler(async (event) => {
  let connection;
  
  try {
    const id = event.context.params.id;
    const body = await readBody(event);
    
    // 토큰에서 사용자 정보 가져오기
    const token = getCookie(event, 'auth_token');
    const user = verifyToken(token);
    
    if (!user) {
      return {
        success: false,
        error: '인증이 필요합니다.'
      };
    }
    
    const pool = await getDbPool();
    connection = await pool.getConnection();
    
    // 작성자 확인
    const result = await connection.execute(
      'SELECT userid FROM tbl_board WHERE bno = :id',
      { id: id }
    );
    
    if (result.rows.length === 0) {
      return {
        success: false,
        error: '게시물을 찾을 수 없습니다.'
      };
    }
    
    if (result.rows[0].USERID !== user.userid) {
      return {
        success: false,
        error: '수정 권한이 없습니다.'
      };
    }
    
    // 게시물 수정
    await connection.execute(
      'UPDATE tbl_board SET title = :title, content = :content WHERE bno = :id',
      {
        title: body.title,
        content: body.content,
        id: id
      },
      { autoCommit: true }
    );
    
    return {
      success: true,
      message: '게시물이 수정되었습니다.'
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