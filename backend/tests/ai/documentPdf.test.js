import { jest } from '@jest/globals';
import { CvParserService } from '../../src/services/cvParserService.js';
import { extractTextFromFile } from '../../src/ai/document.service.js';

describe('PeopleAI PDF document extraction', () => {
  afterEach(() => jest.restoreAllMocks());

  it('extracts readable PDF text through the shared parser without logging file names', async () => {
    const text = 'PeopleInsight employment policy and working-time requirements, section one.';
    const parser = jest.spyOn(CvParserService, 'parseCvBuffer').mockResolvedValue({ text, email: null, phone: null });
    const buffer = Buffer.from('%PDF-1.7 mock PDF bytes');

    await expect(extractTextFromFile({ buffer, originalname: 'policy.pdf', mimetype: 'application/pdf' })).resolves.toBe(text);
    expect(parser).toHaveBeenCalledWith(buffer, 'policy.pdf', { suppressErrors: true });
  });

  it('rejects a falsely named PDF before calling the parser', async () => {
    const parser = jest.spyOn(CvParserService, 'parseCvBuffer');

    await expect(extractTextFromFile({ buffer: Buffer.from('not a PDF document'), originalname: 'policy.pdf', mimetype: 'application/pdf' }))
      .rejects.toThrow(/không khớp định dạng PDF/i);
    expect(parser).not.toHaveBeenCalled();
  });

  it('rejects PDFs whose parser returned no readable content', async () => {
    jest.spyOn(CvParserService, 'parseCvBuffer').mockResolvedValue({ text: '\u0000\u0001', email: null, phone: null });

    await expect(extractTextFromFile({ buffer: Buffer.from('%PDF-1.7 broken'), originalname: 'broken.pdf', mimetype: 'application/pdf' }))
      .rejects.toThrow(/không thể trích xuất nội dung PDF/i);
  });
});
