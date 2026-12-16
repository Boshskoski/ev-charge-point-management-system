import { MailtoHrefPipe } from './mailto-href.pipe';

describe('MailtoHrefPipe', () => {
  it('builds a mailto link', () => {
    expect(new MailtoHrefPipe().transform('support@example.com')).toBe(
      'mailto:support@example.com',
    );
  });
});
