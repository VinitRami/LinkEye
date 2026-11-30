import { describe, expect, it } from 'vitest';
import { brandCheck, icannDomain, isShortener, registrable, riskyTld, scriptWarning } from '../../server/domain.js';

describe('registrable domain', () => {
  it('finds who really runs the site', () => {
    expect(registrable('royalmail.com.secure-login.example')).toBe('secure-login.example');
    expect(registrable('www.hmrc.gov.uk')).toBe('hmrc.gov.uk');
    expect(registrable('track.royalmail.com')).toBe('royalmail.com');
  });

  it('treats hosting platforms as separate sites, but asks the registry about the platform', () => {
    expect(registrable('evri-parcel.pages.dev')).toBe('evri-parcel.pages.dev');
    expect(icannDomain('evri-parcel.pages.dev')).toBe('pages.dev');
  });

  it('returns null for IP addresses', () => {
    expect(registrable('93.184.215.14')).toBeNull();
    expect(registrable('[2606:4700::1111]')).toBeNull();
  });
});

describe('brandCheck', () => {
  it('spots a brand name put in front of another website', () => {
    expect(brandCheck('royalmail.com.secure-login.example')).toEqual({ brand: 'Royal Mail', kind: 'disguise' });
  });

  it('spots a brand inside someone else\'s domain name', () => {
    expect(brandCheck('evri-redelivery.com')).toEqual({ brand: 'Evri', kind: 'disguise' });
  });

  it('spots look-alike letters', () => {
    expect(brandCheck('paypa1.com')).toEqual({ brand: 'PayPal', kind: 'lookalike' });
    expect(brandCheck('xn--pypal-4ve.com')).toEqual({ brand: 'PayPal', kind: 'lookalike' });
    expect(brandCheck('barclys.co.uk')).toEqual({ brand: 'Barclays', kind: 'lookalike' });
  });

  it('leaves the real sites alone', () => {
    for (const host of ['www.royalmail.com', 'www.evri.com', 'www.hmrc.gov.uk', 'www.paypal.com', 'www.barclays.co.uk', 'www.nhs.uk']) {
      expect(brandCheck(host), host).toBeNull();
    }
  });

  it('does not match short names inside other words', () => {
    expect(brandCheck('sandhills.example')).toBeNull();
    expect(brandCheck('applesauce-recipes.example')).toBeNull();
  });
});

describe('small checks', () => {
  it('knows link shorteners', () => {
    expect(isShortener('bit.ly')).toBe(true);
    expect(isShortener('www.tinyurl.com')).toBe(true);
    expect(isShortener('example.com')).toBe(false);
  });

  it('warns about punycode and mixed alphabets', () => {
    expect(scriptWarning('xn--pypal-4ve.com')).toBe(true);
    expect(scriptWarning('www.example.com')).toBe(false);
  });

  it('names cheap endings common in scam texts', () => {
    expect(riskyTld('parcel-help.top')).toBe('.top');
    expect(riskyTld('royalmail.com')).toBeNull();
  });
});
