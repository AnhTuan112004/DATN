import { jest } from '@jest/globals';
import { CvParserService } from '../../src/services/cvParserService.js';
import { extractTextFromFile } from '../../src/ai/document.service.js';

describe('PeopleAI PDF document extraction', () => {
  afterEach(() => jest.restoreAllMocks());

  it('reads an actual single-page PDF and releases the parser without detaching the upload', async () => {
    const content = 'BT /F1 12 Tf 30 700 Td (PeopleInsight QA qa@example.test 0912345678) Tj ET';
    const objects = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
      '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream',
    ];
    let pdf = '%PDF-1.4\n';
    let offsets = 'xref\n0 6\n0000000000 65535 f \n';
    objects.forEach((object, index) => {
      offsets += String(pdf.length).padStart(10, '0') + ' 00000 n \n';
      pdf += (index + 1) + ' 0 obj\n' + object + '\nendobj\n';
    });
    const buffer = Buffer.from(pdf + offsets + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + pdf.length + '\n%%EOF');
    const result = await CvParserService.parseCvBuffer(buffer, 'qa.pdf', { strict: true });
    expect(result.email).toBe('qa@example.test');
    expect(result.phone).toBe('0912345678');
    expect(buffer.subarray(0, 5).toString()).toBe('%PDF-');
    await expect(extractTextFromFile({ buffer, originalname: 'qa.pdf', mimetype: 'application/pdf' })).resolves.toContain('PeopleInsight QA');
  });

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
