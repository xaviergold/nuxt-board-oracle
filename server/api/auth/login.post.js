import bcrypt from 'bcrypt';
import oracledb from 'oracledb';
import { getDbPool } from '../../utils/db';
import { generateToken } from '../../utils/jwt';

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

export default defineEventHandler(async (event) => {
  let connection;
  
  try {
    const body = await readBody(event);
    
    if (!body.userid || !body.password) {
      return {
        success: false,
        error: '아이디와 비밀번호를 입력해주세요.'
      };
    }
    
    const pool = await getDbPool();
    connection = await pool.getConnection();
    
    const result = await connection.execute(
      'SELECT userid, name, password FROM tbl_user WHERE userid = :userid',
      { userid: body.userid }
    );
    
    if (result.rows.length === 0) {
      return {
        success: false,
        error: '아이디 또는 비밀번호가 일치하지 않습니다.'
      };
    }
    
    const user = result.rows[0];
    
    // 비밀번호 확인 (대문자!)
    const isValid = await bcrypt.compare(body.password, user.PASSWORD);
    
    if (!isValid) {
      return {
        success: false,
        error: '아이디 또는 비밀번호가 일치하지 않습니다.'
      };
    }
    
    // JWT 토큰 생성
    const token = generateToken({
      userid: user.USERID,
      name: user.NAME
    });
    
    // 쿠키에 토큰 저장
    setCookie(event, 'auth_token', token, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24,
      path: '/',
      sameSite: 'lax'
    });
    
    setCookie(event, 'user_name', user.NAME, {
      httpOnly: false,
      maxAge: 60 * 60 * 24,
      path: '/',
      sameSite: 'lax'
    });
    
    setCookie(event, 'user_id', user.USERID, {
      httpOnly: false,
      maxAge: 60 * 60 * 24,
      path: '/',
      sameSite: 'lax'
    });
    
    return {
      success: true,
      user: {
        userid: user.USERID,
        name: user.NAME
      }
    };
  } catch (error) {
    console.error('Login error:', error);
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