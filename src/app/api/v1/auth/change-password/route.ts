import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { query } from '@/lib/db';
import { validatePasswordPolicy } from '@/lib/auth-crypto';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function sha256(plain: string): string {
  return crypto.createHash('sha256').update(plain, 'utf8').digest('hex');
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const userId = String(body.userId || '').trim();
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');

    if (!userId) {
      return NextResponse.json(
        { success: false, error: '로그인 계정(ID) 정보를 확인할 수 없습니다. 다시 로그인 후 시도해주세요.' },
        { status: 400 }
      );
    }
    if (!currentPassword) {
      return NextResponse.json(
        { success: false, error: '현재 비밀번호를 입력해주세요.' },
        { status: 400 }
      );
    }

    const policy = validatePasswordPolicy(newPassword);
    if (!policy.isValid) {
      return NextResponse.json(
        { success: false, error: `새 비밀번호 정책 불충족: ${policy.message}` },
        { status: 400 }
      );
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        { success: false, error: '새 비밀번호는 현재 비밀번호와 다르게 설정해주세요.' },
        { status: 400 }
      );
    }

    // 1. MpsiUserAccount에서 계정 조회
    const userRes = await query(
      'SELECT * FROM "MpsiUserAccount" WHERE LOWER("userId") = LOWER($1) LIMIT 1',
      [userId]
    );

    if (userRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: `등록된 계정(${userId})을 찾을 수 없습니다.` },
        { status: 404 }
      );
    }

    const userRow = userRes.rows[0];
    const currentHash = sha256(currentPassword);
    const storedHash = String(userRow.passwordHash || '').toLowerCase();

    if (currentHash.toLowerCase() !== storedHash) {
      return NextResponse.json(
        { success: false, error: '현재 비밀번호가 일치하지 않습니다.' },
        { status: 401 }
      );
    }

    const newHash = sha256(newPassword);

    // 2. MpsiUserAccount 비밀번호 업데이트
    await query(
      `UPDATE "MpsiUserAccount"
       SET "passwordHash" = $1, "updatedAt" = NOW() AT TIME ZONE 'Asia/Seoul'
       WHERE "id" = $2`,
      [newHash, userRow.id]
    );

    // 3. Personnel 테이블 Note JSON의 passwordHash도 함께 동기화 (존재 시)
    try {
      const enterpriseId = process.env.NEXT_PUBLIC_NODE_ID || 'MPSI_HQ';
      const pRes = await query(
        'SELECT "PersonnelSequenceNo", "Note" FROM "Personnel" WHERE "EnterpriseID" = $1 AND LOWER("PersonnelID") = LOWER($2) LIMIT 1',
        [enterpriseId, userRow.userId]
      );
      if (pRes.rows.length > 0) {
        let noteObj: Record<string, any> = {};
        if (pRes.rows[0].Note) {
          try {
            noteObj = JSON.parse(pRes.rows[0].Note);
          } catch {
            noteObj = {};
          }
        }
        noteObj.passwordHash = newHash;
        await query(
          `UPDATE "Personnel"
           SET "Note" = $1, "ModificationDateTime" = NOW() AT TIME ZONE 'Asia/Seoul'
           WHERE "PersonnelSequenceNo" = $2`,
          [JSON.stringify(noteObj), pRes.rows[0].PersonnelSequenceNo]
        );
      }
    } catch (syncErr) {
      console.warn('Personnel password sync warning:', syncErr);
    }

    return NextResponse.json({
      success: true,
      message: '비밀번호가 성공적으로 변경되었습니다.',
      data: {
        userId: userRow.userId,
        passwordHash: newHash,
      },
    });
  } catch (error: any) {
    console.error('POST /api/v1/auth/change-password error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || '비밀번호 변경 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}
