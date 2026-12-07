import {
  backoffDelay,
  credentialsChanged,
  isAuthRejectionMessage,
  isWrongPasswordLogin,
  LOGIN_WRONG_PASSWORD_CODE,
  normalizeBossUrl,
  SOCKET_RECONNECT_BACKOFF_MS,
} from '../../shared/employee/employeeConnection';

describe('employeeConnection', () => {
  describe('backoffDelay', () => {
    it('returns scheduled delays and clamps to last entry', () => {
      expect(backoffDelay(0, SOCKET_RECONNECT_BACKOFF_MS)).toBe(1_000);
      expect(backoffDelay(2, SOCKET_RECONNECT_BACKOFF_MS)).toBe(5_000);
      expect(backoffDelay(99, SOCKET_RECONNECT_BACKOFF_MS)).toBe(30_000);
    });

    it('handles negative, NaN, and empty schedules safely', () => {
      expect(backoffDelay(-3, SOCKET_RECONNECT_BACKOFF_MS)).toBe(1_000);
      expect(backoffDelay(Number.NaN, SOCKET_RECONNECT_BACKOFF_MS)).toBe(1_000);
      expect(backoffDelay(0, [])).toBe(0);
    });
  });

  describe('normalizeBossUrl', () => {
    it('adds http:// when missing and strips query/hash/trailing slash', () => {
      expect(normalizeBossUrl('192.168.1.10:9900/')).toBe('http://192.168.1.10:9900');
      expect(normalizeBossUrl('https://boss.example.com/sub/?a=1#h')).toBe('https://boss.example.com/sub');
      expect(normalizeBossUrl('  ')).toBe('');
      expect(normalizeBossUrl(null)).toBe('');
    });
  });

  describe('credentialsChanged', () => {
    it('ignores formatting differences in URL', () => {
      expect(
        credentialsChanged(
          { bossUrl: 'http://192.168.1.10:9900/', token: 'abc' },
          { bossUrl: '192.168.1.10:9900', token: 'abc' }
        )
      ).toBe(false);
    });

    it('detects URL or token changes', () => {
      expect(
        credentialsChanged(
          { bossUrl: 'https://a.example.com', token: 'abc' },
          { bossUrl: 'https://b.example.com', token: 'abc' }
        )
      ).toBe(true);
      expect(
        credentialsChanged(
          { bossUrl: 'https://a.example.com', token: 'abc' },
          { bossUrl: 'https://a.example.com', token: 'xyz' }
        )
      ).toBe(true);
    });
  });

  describe('isAuthRejectionMessage', () => {
    it('matches permanent auth rejections and ignores transient failures', () => {
      expect(isAuthRejectionMessage('Invalid token')).toBe(true);
      expect(isAuthRejectionMessage('JWT expired')).toBe(true);
      expect(isAuthRejectionMessage('Employee not found or inactive')).toBe(true);
      expect(isAuthRejectionMessage('Authentication failed')).toBe(false);
      expect(isAuthRejectionMessage('')).toBe(false);
    });
  });

  describe('isWrongPasswordLogin', () => {
    it('detects wrong password by code or legacy message', () => {
      expect(isWrongPasswordLogin({ success: false, code: LOGIN_WRONG_PASSWORD_CODE })).toBe(true);
      expect(isWrongPasswordLogin({ success: false, error: 'Mật khẩu không đúng' })).toBe(true);
      expect(isWrongPasswordLogin({ success: false, error: 'ECONNREFUSED' })).toBe(false);
      expect(isWrongPasswordLogin({ success: true })).toBe(false);
    });
  });
});
