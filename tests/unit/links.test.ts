import { describe, expect, it } from 'vitest';
import { extractLinks, toUrl } from '../../server/links.js';

describe('extractLinks', () => {
  it('finds the link in a scam text and drops trailing punctuation', () => {
    const text = 'Royal Mail: your parcel is waiting. Pay the £1.45 fee at https://rml-track.example/p/48213.';
    expect(extractLinks(text)).toEqual(['https://rml-track.example/p/48213']);
  });

  it('finds bare domains with a real ending, in order, without duplicates', () => {
    const text = 'Go to evri-redelivery.com/track now, or www.gov.uk. Again: evri-redelivery.com/track';
    expect(extractLinks(text)).toEqual(['evri-redelivery.com/track', 'www.gov.uk']);
  });

  it('ignores email addresses, file names and abbreviations', () => {
    expect(extractLinks('Write to help@bank.co.uk about invoice.pdf, e.g. today')).toEqual([]);
  });

  it('keeps brackets that belong to the link and drops the ones around it', () => {
    expect(extractLinks('(see https://en.example/wiki/A_(b))')).toEqual(['https://en.example/wiki/A_(b)']);
    expect(extractLinks('(https://a.example/x)')).toEqual(['https://a.example/x']);
  });

  it('accepts http and https links with any ending, but bare ones only with a real ending', () => {
    expect(extractLinks('http://secure-login.example/pay')).toEqual(['http://secure-login.example/pay']);
    expect(extractLinks('secure-login.example/pay')).toEqual([]);
  });

  it('returns nothing for plain text', () => {
    expect(extractLinks('Your parcel is waiting, call us back')).toEqual([]);
  });
});

describe('toUrl', () => {
  it('adds https:// when there is no scheme', () => {
    expect(toUrl('evri-redelivery.com/track')?.href).toBe('https://evri-redelivery.com/track');
  });

  it('keeps an explicit scheme', () => {
    expect(toUrl('http://a.example/')?.href).toBe('http://a.example/');
  });

  it('returns null for something that is not a URL', () => {
    expect(toUrl('http://')).toBeNull();
  });
});
