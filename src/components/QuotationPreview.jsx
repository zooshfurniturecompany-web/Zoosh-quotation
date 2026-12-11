import React, { useState } from 'react';
import { currSymbol, fmtNum, numberToWords } from '../utils/currency';
import { DEFAULT_ZOOSH_LOGO } from '../utils/logo';
import { detailLines, hasStructuredDetails, groupItemsByRoom, FABRIC_SHORT } from '../utils/productDetails';
export default function QuotationPreview({ quote, onBack, onEdit, onReview, onDownloadPDF }) {
  const [showLogo, setShowLogo] = useState(true);

  const isGstRemoved = Boolean(quote.taxPricing?.removeGst) || 
    (quote.taxPricing?.gst !== undefined && quote.taxPricing?.gst !== '' && parseFloat(quote.taxPricing?.gst) === 0);
  const gst = isGstRemoved ? 0 : (parseFloat(quote.taxPricing?.gst) || 0);
  const disc = parseFloat(quote.taxPricing?.disc) || 0;
  const sym = currSymbol(quote.curr);
  let sub = 0;

  const items = quote.items || [];
  
  // Calculate Subtotal
  items.forEach(id => {
    const u = parseFloat(quote.itemData[id]?.unit) || 0;
    const q = parseInt(quote.itemData[id]?.qty) || 0;
    sub += u * q;
  });

  const discAmt = sub * (disc / 100);
  const taxable = sub - discAmt;
  const gstAmt = isGstRemoved ? 0 : taxable * (gst / 100);
  const net = taxable + gstAmt;

  // Each quotation prints its own terms and conditions.
  const notesList = (quote.terms?.text || '')
    .split('\n')
    .filter(t => t.trim());

  const logoSrc = showLogo ? (quote.logoData || DEFAULT_ZOOSH_LOGO) : null;

  return (
    <div>
      {/* Consolidated Toolbar: Back + Edit + Review + Preview Toggle + Only Two Download Options */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {onBack && (
            <button
              type="button"
              className="nav-btn outline"
              style={{ background: '#fff', color: 'var(--black)', padding: '8px 16px', fontSize: '11px', border: '1px solid var(--border)' }}
              onClick={onBack}
            >
              ← Back to Dashboard
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              className="nav-btn outline"
              style={{ background: '#fff', color: 'var(--black)', padding: '8px 16px', fontSize: '11px', border: '1px solid var(--border)' }}
              onClick={() => onEdit(quote)}
            >
              ✏ Edit Quotation
            </button>
          )}
          {onReview && (
            <button
              type="button"
              className="nav-btn outline"
              style={{ background: '#fff', color: 'var(--black)', padding: '8px 16px', fontSize: '11px', border: '1px solid var(--black)', fontWeight: 600 }}
              onClick={() => onReview(quote)}
            >
              Review
            </button>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Preview:
            </span>
            <div style={{ display: 'inline-flex', border: '1px solid var(--black)', borderRadius: 0 }}>
              <button
                type="button"
                style={{
                  padding: '6px 14px',
                  fontSize: '11px',
                  fontWeight: 700,
                  background: showLogo ? 'var(--black)' : 'var(--white)',
                  color: showLogo ? 'var(--white)' : 'var(--black)',
                  border: 'none',
                  cursor: 'pointer'
                }}
                onClick={() => setShowLogo(true)}
              >
                With Logo
              </button>
              <button
                type="button"
                style={{
                  padding: '6px 14px',
                  fontSize: '11px',
                  fontWeight: 700,
                  background: !showLogo ? 'var(--black)' : 'var(--white)',
                  color: !showLogo ? 'var(--white)' : 'var(--black)',
                  border: 'none',
                  borderLeft: '1px solid var(--black)',
                  cursor: 'pointer'
                }}
                onClick={() => setShowLogo(false)}
              >
                Without Logo
              </button>
            </div>
          </div>
        </div>

        {/* Exactly Two Download Options */}
        {onDownloadPDF && (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className="nav-btn gold"
              style={{ background: 'var(--black)', color: 'var(--white)', padding: '8px 18px', fontSize: '11px', border: '1px solid var(--black)' }}
              onClick={() => onDownloadPDF(quote, true)}
            >
              ⬇ PDF (With Logo)
            </button>
            <button
              type="button"
              className="nav-btn outline"
              style={{ background: 'var(--white)', color: 'var(--black)', border: '1px solid var(--black)', padding: '8px 18px', fontSize: '11px' }}
              onClick={() => onDownloadPDF(quote, false)}
            >
              ⬇ PDF (Without Logo)
            </button>
          </div>
        )}
      </div>

      <div id="quotation-doc">
        {/* HEADER */}
        {showLogo ? (
          <>
            <div className="doc-header">
              <div className="doc-logo-area">
                {logoSrc && <img src={logoSrc} className="doc-logo-img" alt="ZOOSH Logo" />}
                <div>
                  <div style={{ fontFamily: 'var(--font-serif)', fontSize: '14px', fontWeight: 700, color: 'var(--black)', lineHeight: 1.5, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {quote.company?.name || 'ZOOSH'}
                  </div>
                  <div className="doc-company">{quote.company?.addr || 'Palakkad, Kerala, India'}</div>
                  <div style={{ fontSize: '9px', color: 'var(--gray)', marginTop: '4px', fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase' }}>
                    {quote.company?.tag || 'Custom Furniture Company'}
                  </div>
                </div>
              </div>
              <div className="doc-meta-right">
                <div className="doc-no">Doc. No. : {quote.no || 'QTN'}</div>
                <div className="doc-to">
                  To, &nbsp;<strong>{quote.client?.name || '—'}</strong>
                  {quote.client?.co && <><br />{quote.client.co}</>}
                  <br />Date: {quote.date || ''}
                </div>
                {quote.valid && (
                  <div style={{ fontSize: '11px', color: 'var(--gray)', marginTop: '6px' }}>
                    Valid Until: {quote.valid}
                  </div>
                )}
              </div>
            </div>

            {/* CONTACT BAR */}
            <div className="doc-contact">
              <span>🌐 {quote.company?.web || 'www.zoosh.in'}</span>
              <span>📞 {quote.company?.phone || '+91 9567193992'}</span>
              <span>✉ {quote.company?.email || 'zooshfurniturecompany@gmail.com'}</span>
            </div>
          </>
        ) : (
          <div className="doc-header">
            <div className="doc-company-info">
              <div className="doc-company-address" style={{ fontSize: '12px', color: 'var(--near-black)', lineHeight: 1.6, maxWidth: '340px', fontWeight: 500 }}>
                {quote.company?.addr || 'Palakkad, Kerala, India'}
              </div>
            </div>
            <div className="doc-meta-right">
              <div className="doc-no">Doc. No. : {quote.no || 'QTN'}</div>
              <div className="doc-to">
                To, &nbsp;<strong>{quote.client?.name || '—'}</strong>
                {quote.client?.co && <><br />{quote.client.co}</>}
                <br />Date: {quote.date || ''}
              </div>
              {quote.valid && (
                <div style={{ fontSize: '11px', color: 'var(--gray)', marginTop: '6px' }}>
                  Valid Until: {quote.valid}
                </div>
              )}
            </div>
          </div>
        )}

      {/* TABLE */}
      <table className="doc-table">
        <thead>
          <tr>
            <th style={{ width: '36px' }}>No.</th>
            <th style={{ width: '96px' }}>Reference</th>
            <th>Item &amp; Dimensions</th>
            <th>Materials</th>
            <th className="num">Price ({sym})</th>
            <th className="num">Qty</th>
            <th className="num">Total ({sym})</th>
          </tr>
        </thead>
        <tbody>
          {groupItemsByRoom(items, quote.itemData).map((grp) => (
            <React.Fragment key={`room-${grp.room}`}>
              <tr className="cat-row">
                <td colSpan="7">{grp.room}</td>
              </tr>
              {grp.ids.map((id) => {
                const idx = items.indexOf(id);
                const itm = quote.itemData[id] || {};
                const name = itm.name || `Item #${idx + 1}`;
                const spec = itm.spec || '';
                const details = detailLines(itm);
                const structured = hasStructuredDetails(itm);
                const unit = parseFloat(itm.unit) || 0;
                const qty = parseInt(itm.qty) || 0;
                const utype = itm.utype || 'nos';
                const line = unit * qty;
                const photo = quote.itemPhotos?.[id];

                return (
                  <tr className="item-row" key={id}>
                    <td className="item-no">{idx + 1}</td>
                    <td className="ref-img-cell">
                      {photo ? (
                        <img src={photo} className="ref-img-thumb" alt={name} />
                      ) : (
                        <div className="ref-img-empty">🪑</div>
                      )}
                    </td>
                    <td>
                      <div className="item-name">{name}</div>
                      {structured ? (
                        details.measures.map((m, mi) => (
                          <div key={mi} className="item-dim">
                            {m.length && <strong>{m.length} cm L</strong>}
                            {m.length && m.width && ' × '}
                            {m.width && <strong>{m.width} cm W</strong>}
                            {!m.length && !m.width && m.text}
                          </div>
                        ))
                      ) : null}
                      {(!structured || spec) && <div className="item-desc-spec">{spec}</div>}
                    </td>
                    <td>
                      {structured && details.materials.map((m, mi) => (
                        <div key={mi} className="item-mat">
                          {m.cat}{m.cat && m.val ? ' - ' : ''}<strong>{m.val}</strong>
                        </div>
                      ))}
                      {structured && details.fabric && <div className="item-fabric-note">{FABRIC_SHORT}</div>}
                    </td>
                    <td className="num-cell" data-label="Price">{unit ? fmtNum(unit) : '—'}</td>
                    <td className="num-cell" data-label="Qty">{qty} <span className="unit-cell">{utype}</span></td>
                    <td className="num-cell" data-label="Total">{line ? fmtNum(line) : '—'}</td>
                  </tr>
                );
              })}
            </React.Fragment>
          ))}
        </tbody>
      </table>

      {/* TOTALS */}
      <div className="doc-totals">
        <div className="doc-totals-inner">
          <div className="dt-row">
            <span className="dt-label">TOTAL AMOUNT</span>
            <span className="dt-val">{fmtNum(sub)}</span>
          </div>
          {disc > 0 && (
            <div className="dt-row">
              <span className="dt-label">DISCOUNT ({disc}%)</span>
              <span className="dt-val" style={{ color: 'var(--black)' }}>− {fmtNum(discAmt)}</span>
            </div>
          )}
          {!isGstRemoved && (
            <div className="dt-row">
              <span className="dt-label">G.S.T AMOUNT {gst}%</span>
              <span className="dt-val">{fmtNum(gstAmt)}</span>
            </div>
          )}
          <div className="dt-row net-row">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
              <span className="dt-label">NET AMOUNT {isGstRemoved ? '(GST EXCLUDED)' : ''}</span>
              {isGstRemoved && (
                <span style={{ fontSize: '10px', color: 'var(--muted)', fontStyle: 'italic', fontFamily: 'var(--font-sans)', fontWeight: 400, textTransform: 'none', letterSpacing: 0, marginTop: '2px' }}>
                  Total amount is the price which is GST excluded
                </span>
              )}
            </div>
            <span className="dt-val" style={{ color: 'var(--black)', fontWeight: 800 }}>{fmtNum(net)}</span>
          </div>
          <div className="dt-row" style={{ borderTop: '1px dashed var(--border)', background: 'var(--near-white)', padding: '8px 0' }}>
            <span className="dt-label" style={{ fontStyle: 'italic' }}>In Words</span>
            <span className="dt-val" style={{ fontSize: '11px', color: 'var(--near-black)', textAlign: 'right', maxWidth: '220px', lineHeight: 1.4 }}>
              {numberToWords(net)}
            </span>
          </div>
        </div>
      </div>

      {/* TERMS */}
      <div className="doc-terms">
        <div className="doc-terms-title">Terms and Conditions</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ flex: 1, minWidth: '220px' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--black)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Notes:
            </div>
            <ul>
              {notesList.map((note, index) => (
                <li key={index}>
                  {note.indexOf(':') > 0 && note.indexOf(':') < 60
                    ? <><strong>{note.slice(0, note.indexOf(':') + 1)}</strong>{note.slice(note.indexOf(':') + 1)}</>
                    : note}
                </li>
              ))}
            </ul>
          </div>
          <div style={{ textAlign: 'right', minWidth: '120px' }}>
            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--black)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {quote.terms?.signName || ''}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--gray)', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '2px' }}>
              {quote.terms?.signDesg || ''}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--gray)', marginTop: '6px' }}>Thank you.</div>
          </div>
        </div>
      </div>

      {/* CLIENT ACCEPTANCE — last page */}
      <div className="doc-sign">
        <div className="doc-sign-title">Client Acceptance</div>
        <div className="doc-sign-grid">
          <div className="doc-sign-field"><div className="doc-sign-line"></div><span>Client Signature</span></div>
          <div className="doc-sign-field"><div className="doc-sign-line"></div><span>Name</span></div>
          <div className="doc-sign-field"><div className="doc-sign-line"></div><span>Date</span></div>
        </div>
      </div>

      {/* Version History (Hidden on Print) */}
      {quote.history && quote.history.length > 0 && (
        <div className="doc-terms no-print" style={{ borderTop: '1px solid var(--black)', background: '#fff' }}>
          <div className="doc-terms-title">⏳ Version History</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {quote.history.map((h, i) => {
              const dateStr = new Date(h.timestamp).toLocaleString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', borderBottom: '1px solid var(--border)', paddingBottom: '4px' }}>
                  <span style={{ fontWeight: 700 }}>Revision {h.revision}</span>
                  <span style={{ color: 'var(--gray)' }}>
                    {h.type === 'created' ? 'Created' : 'Updated'} on {dateStr}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* FOOTER */}
      <div className="doc-footer">
        <div className="doc-footer-brand">
          {showLogo ? (
            <>
              {(quote.company?.name || 'ZOOSH').split(' ').slice(0, 2).join(' ')} <span>|</span>
            </>
          ) : (
            <>
              QUOTATION <span>|</span>
            </>
          )}
        </div>
        <div className="doc-footer-sign">
          <strong>{showLogo ? (quote.terms?.signName || 'LISHA') : (quote.terms?.signName || '')}</strong><br />
          {showLogo ? (quote.terms?.signDesg || 'Administrator') : (quote.terms?.signDesg || '')}<br />
          {(quote.company?.phone && (showLogo || !quote.company.phone.toLowerCase().includes('zoosh'))) ? quote.company.phone : ''}
        </div>
      </div>
    </div>
  </div>
  );
}
