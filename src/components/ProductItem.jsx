import React, { useState } from 'react';
import { AF_DATA, AF_STRUCTURE_KEYS, generateDescription } from '../utils/autofill';
import { currSymbol, fmtNum } from '../utils/currency';
import {
  ROOM_OPTIONS,
  FABRIC_NOTE,
  MEASURE_LABEL_SUGGESTIONS,
  MATERIAL_CATEGORY_SUGGESTIONS,
  MATERIAL_VALUE_SUGGESTIONS,
  hasFabric,
} from '../utils/productDetails';

export default function ProductItem({
  id,
  index,
  itemData,
  photo,
  afState,
  currency,
  onUpdateField,
  onUpdateAutoFill,
  onImageUpload,
  onRemove,
}) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        onImageUpload(id, event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        onImageUpload(id, event.target.result);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const getAfState = () => {
    return afState || {
      selections: {},
      upholstery: [],
      rope: [],
      cane: [],
      finishes: [],
    };
  };

  const currentAf = getAfState();

  const toggleStructure = (struct) => {
    const newSelections = { ...(currentAf.selections || {}) };
    if (newSelections[struct]) {
      delete newSelections[struct];
    } else {
      newSelections[struct] = { subtypes: [] };
    }
    
    // Recalculate finishes: keep only those valid for remaining structures
    const validFinishes = new Set();
    Object.keys(newSelections).forEach(key => {
      (AF_DATA[key]?.finishes || []).forEach(f => validFinishes.add(f));
    });
    const newFinishes = (currentAf.finishes || []).filter(f => validFinishes.has(f));

    onUpdateAutoFill(id, {
      ...currentAf,
      selections: newSelections,
      finishes: newFinishes,
    });
  };

  const toggleSubtype = (struct, sub) => {
    const newSelections = { ...(currentAf.selections || {}) };
    if (!newSelections[struct]) return;

    let newSubs = [...(newSelections[struct].subtypes || [])];
    if (newSubs.includes(sub)) {
      newSubs = newSubs.filter(s => s !== sub);
    } else {
      newSubs.push(sub);
    }

    newSelections[struct] = { ...newSelections[struct], subtypes: newSubs };
    onUpdateAutoFill(id, { ...currentAf, selections: newSelections });
  };

  const toggleUph = (opt) => {
    let newUph = [...(currentAf.upholstery || [])];
    if (newUph.includes(opt)) {
      newUph = newUph.filter(x => x !== opt);
    } else {
      newUph.push(opt);
    }
    onUpdateAutoFill(id, { ...currentAf, upholstery: newUph });
  };

  const toggleRope = (opt) => {
    let newRope = [...(currentAf.rope || [])];
    if (newRope.includes(opt)) {
      newRope = newRope.filter(x => x !== opt);
    } else {
      newRope.push(opt);
    }
    onUpdateAutoFill(id, { ...currentAf, rope: newRope });
  };

  const toggleCane = (opt) => {
    let newCane = [...(currentAf.cane || [])];
    if (newCane.includes(opt)) {
      newCane = newCane.filter(x => x !== opt);
    } else {
      newCane.push(opt);
    }
    onUpdateAutoFill(id, { ...currentAf, cane: newCane });
  };

  const toggleFinish = (finish) => {
    let newFinishes = [...(currentAf.finishes || [])];
    if (newFinishes.includes(finish)) {
      newFinishes = newFinishes.filter(x => x !== finish);
    } else {
      newFinishes.push(finish);
    }
    onUpdateAutoFill(id, { ...currentAf, finishes: newFinishes });
  };

  const handleGenerate = () => {
    const desc = generateDescription(itemData.name, currentAf);
    if (desc) {
      onUpdateField(id, 'spec', desc);
    } else {
      alert('Please select at least one Structure option.');
    }
  };

  // Determine which sections to show
  const showSubsections = Object.keys(currentAf.selections || {}).length > 0;
  
  // Compile all available finishes for active structures
  const availableFinishes = new Set();
  Object.keys(currentAf.selections || {}).forEach(key => {
    (AF_DATA[key]?.finishes || []).forEach(f => availableFinishes.add(f));
  });

  // ----- Measurements and materials (line-by-line lists) -----
  const measures = itemData.measures || [];
  const materials = itemData.materials || [];

  const setMeasures = (next) => onUpdateField(id, 'measures', next);
  const setMaterials = (next) => onUpdateField(id, 'materials', next);

  const updateMeasure = (i, key, val) =>
    setMeasures(measures.map((m, idx) => (idx === i ? { ...m, [key]: val } : m)));
  const removeMeasure = (i) => setMeasures(measures.filter((_, idx) => idx !== i));
  const addMeasure = () => setMeasures([...measures, { label: '', length: '', width: '', height: '' }]);

  const updateMaterial = (i, key, val) =>
    setMaterials(materials.map((m, idx) => (idx === i ? { ...m, [key]: val } : m)));
  const removeMaterial = (i) => setMaterials(materials.filter((_, idx) => idx !== i));
  const addMaterial = (cat = '', val = '') => setMaterials([...materials, { cat, val }]);
  const addFabricRow = () => {
    if (!hasFabric(itemData)) addMaterial('Fabric', 'Standard fabric (₹700/m)');
  };

  const rowInput = { fontSize: '13px', padding: '6px 8px' };
  const rowBtn = { border: 'none', background: 'none', cursor: 'pointer', fontSize: '14px', color: 'var(--gray)', padding: '0 4px' };

  const price = parseFloat(itemData.unit) || 0;
  const qty = parseInt(itemData.qty) || 0;
  const lineTotal = price * qty;

  return (
    <div className="item-wrap">
      <div className="item-hdr">
        <div className="item-hdr-left">Item #{index + 1}</div>
        <button className="del-btn" type="button" onClick={() => onRemove(id)}>
          ✕ Remove
        </button>
      </div>

      <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div>
          <span className="lbl">Reference Image</span>
          <label 
            className={`ref-box ${isDragging ? 'dragging' : ''}`} 
            title="Click or drag image here to upload"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {photo ? (
              <div className="ref-image-container">
                <img
                  src={photo}
                  alt="Product Preview"
                  className="ref-preview-img"
                />
                <div className="ref-replace-overlay">Replace Image</div>
              </div>
            ) : (
              <>
                <div className="ri">🖼</div>
                <div className="rt">Upload / Drag & Drop</div>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
          </label>
        </div>

        <div style={{ flex: 1, minWidth: '200px' }}>
          <div className="g2" style={{ marginBottom: '10px' }}>
            <div className="span2">
              <span className="lbl">Product / Item Name</span>
              <input
                className="inp"
                value={itemData.name || ''}
                placeholder="e.g. DINING CHAIR"
                style={{ fontWeight: 700 }}
                onChange={(e) => onUpdateField(id, 'name', e.target.value)}
              />
            </div>
            <div>
              <span className="lbl">Room / Category</span>
              <select
                className="inp"
                value={itemData.room || ''}
                onChange={(e) => onUpdateField(id, 'room', e.target.value)}
              >
                <option value="">— Not set (Other) —</option>
                {ROOM_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          </div>

          {/* ===== AUTO-FILL DESCRIPTION ===== */}
          <div className="autofill-panel">
            <div className="autofill-title">⚡ Auto-Fill Description</div>
            
            {/* Structure Selection */}
            <div className="af-section">
              <div className="af-section-label">Structure</div>
              <div className="af-options">
                {AF_STRUCTURE_KEYS.map((key) => {
                  const isSelected = !!currentAf.selections?.[key];
                  return (
                    <span
                      key={key}
                      className={`af-chip ${isSelected ? 'selected' : ''}`}
                      onClick={() => toggleStructure(key)}
                    >
                      {key}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Subtypes (Wood types, Plywood types, Metal types) */}
            {showSubsections && (
              <div id={`af-subtypes-${id}`}>
                {Object.keys(currentAf.selections || {}).map((structKey) => {
                  const subtypesList = AF_DATA[structKey]?.subtypes || [];
                  if (subtypesList.length === 0) return null;

                  return (
                    <div className="af-sub-section" key={structKey}>
                      <div className="af-sub-label">
                        {structKey === 'METAL' ? 'METAL — Finish Type' : `${structKey} — Type`}
                      </div>
                      <div className="af-options">
                        {subtypesList.map((sub) => {
                          const isSubSelected = currentAf.selections[structKey]?.subtypes?.includes(sub);
                          return (
                            <span
                              key={sub}
                              className={`af-chip ${isSubSelected ? 'selected' : ''}`}
                              onClick={() => toggleSubtype(structKey, sub)}
                            >
                              {sub}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Upholstery */}
            {showSubsections && (
              <>
                <div className="af-divider"></div>
                <div className="af-section">
                  <div className="af-section-label">Upholstery</div>
                  <div className="af-options">
                    {['Back rest', 'Seating', 'Arm rest', 'Headboard'].map((opt) => {
                      const isSelected = currentAf.upholstery?.includes(opt);
                      return (
                        <span
                          key={opt}
                          className={`af-chip ${isSelected ? 'selected' : ''}`}
                          onClick={() => toggleUph(opt)}
                        >
                          {opt}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* Rope */}
            {showSubsections && (
              <>
                <div className="af-divider"></div>
                <div className="af-section">
                  <div className="af-section-label">Rope</div>
                  <div className="af-options">
                    {['Back rest', 'Seating', 'Arm rest', 'Headboard'].map((opt) => {
                      const isSelected = currentAf.rope?.includes(opt);
                      return (
                        <span
                          key={opt}
                          className={`af-chip ${isSelected ? 'selected' : ''}`}
                          onClick={() => toggleRope(opt)}
                        >
                          {opt}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* Cane */}
            {showSubsections && (
              <>
                <div className="af-divider"></div>
                <div className="af-section">
                  <div className="af-section-label">Cane</div>
                  <div className="af-options">
                    {['Back rest', 'Seating', 'Arm rest', 'Headboard'].map((opt) => {
                      const isSelected = currentAf.cane?.includes(opt);
                      return (
                        <span
                          key={opt}
                          className={`af-chip ${isSelected ? 'selected' : ''}`}
                          onClick={() => toggleCane(opt)}
                        >
                          {opt}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* Finishes */}
            {showSubsections && availableFinishes.size > 0 && (
              <>
                <div className="af-divider"></div>
                <div className="af-section">
                  <div className="af-section-label">Finishes</div>
                  <div className="af-options">
                    {[...availableFinishes].map((finish) => {
                      const isSelected = currentAf.finishes?.includes(finish);
                      return (
                        <span
                          key={finish}
                          className={`af-chip ${isSelected ? 'selected' : ''}`}
                          onClick={() => toggleFinish(finish)}
                        >
                          {finish}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            <button className="af-generate-btn" type="button" onClick={handleGenerate}>
              ✦ Generate Description
            </button>
          </div>

          {/* ===== MEASUREMENTS ===== */}
          <div style={{ marginBottom: '12px' }}>
            <span className="lbl">Measurements</span>
            <datalist id={`measure-labels-${id}`}>
              {MEASURE_LABEL_SUGGESTIONS.map((s) => <option key={s} value={s} />)}
            </datalist>
            {measures.map((m, i) => (
              <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: '6px', alignItems: 'center' }}>
                <input
                  className="inp"
                  style={{ ...rowInput, maxWidth: '150px' }}
                  list={`measure-labels-${id}`}
                  placeholder="Label (optional)"
                  value={m.label || ''}
                  onChange={(e) => updateMeasure(i, 'label', e.target.value)}
                />
                <input
                  className="inp"
                  style={{ ...rowInput, maxWidth: '110px' }}
                  inputMode="decimal"
                  placeholder="Length (cm)"
                  value={m.length || ''}
                  onChange={(e) => updateMeasure(i, 'length', e.target.value)}
                />
                <input
                  className="inp"
                  style={{ ...rowInput, maxWidth: '110px' }}
                  inputMode="decimal"
                  placeholder="Width (cm)"
                  value={m.width || ''}
                  onChange={(e) => updateMeasure(i, 'width', e.target.value)}
                />
                <input
                  className="inp"
                  style={{ ...rowInput, maxWidth: '110px' }}
                  inputMode="decimal"
                  placeholder="Height (cm)"
                  value={m.height || ''}
                  onChange={(e) => updateMeasure(i, 'height', e.target.value)}
                />
                <button type="button" style={rowBtn} onClick={() => removeMeasure(i)} title="Remove">✕</button>
              </div>
            ))}
            <button type="button" className="add-item-btn" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={addMeasure}>
              + Add Measurement
            </button>
          </div>

          {/* ===== MATERIALS ===== */}
          <div style={{ marginBottom: '12px' }}>
            <span className="lbl">Materials</span>
            <datalist id={`material-cats-${id}`}>
              {MATERIAL_CATEGORY_SUGGESTIONS.map((s) => <option key={s} value={s} />)}
            </datalist>
            <datalist id={`material-vals-${id}`}>
              {MATERIAL_VALUE_SUGGESTIONS.map((s) => <option key={s} value={s} />)}
            </datalist>
            {materials.map((m, i) => (
              <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: '6px', alignItems: 'center' }}>
                <input
                  className="inp"
                  style={{ ...rowInput, maxWidth: '180px' }}
                  list={`material-cats-${id}`}
                  placeholder="Category (e.g. Wood)"
                  value={m.cat || ''}
                  onChange={(e) => updateMaterial(i, 'cat', e.target.value)}
                />
                <input
                  className="inp"
                  style={rowInput}
                  list={`material-vals-${id}`}
                  placeholder="e.g. Ash Teak"
                  value={m.val || ''}
                  onChange={(e) => updateMaterial(i, 'val', e.target.value)}
                />
                <button type="button" style={rowBtn} onClick={() => removeMaterial(i)} title="Remove">✕</button>
              </div>
            ))}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button type="button" className="add-item-btn" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => addMaterial()}>
                + Add Material
              </button>
              <button type="button" className="add-item-btn" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={addFabricRow} disabled={hasFabric(itemData)}>
                + Add Fabric (with note)
              </button>
            </div>
            {hasFabric(itemData) && (
              <div style={{ fontSize: '11px', color: 'var(--gray)', fontStyle: 'italic', marginTop: '6px' }}>
                Shown on the quotation under this product: {FABRIC_NOTE}
              </div>
            )}
          </div>

          <div style={{ marginBottom: '10px' }}>
            <span className="lbl">Additional Notes (optional)</span>
            <textarea
              className="inp"
              rows="2"
              value={itemData.spec || ''}
              placeholder="Anything extra that is not covered above..."
              onChange={(e) => onUpdateField(id, 'spec', e.target.value)}
            />
          </div>

          <div className="g4">
            <div>
              <span className="lbl">Unit Price ({currSymbol(currency)})</span>
              <input
                className="inp"
                type="number"
                value={itemData.unit || ''}
                placeholder="0.00"
                min="0"
                step="0.01"
                onChange={(e) => onUpdateField(id, 'unit', e.target.value)}
              />
            </div>
            <div>
              <span className="lbl">Qty</span>
              <input
                className="inp"
                type="number"
                value={itemData.qty || '1'}
                min="1"
                onChange={(e) => onUpdateField(id, 'qty', e.target.value)}
              />
            </div>
            <div>
              <span className="lbl">Unit Type</span>
              <input
                className="inp"
                value={itemData.utype || 'nos'}
                onChange={(e) => onUpdateField(id, 'utype', e.target.value)}
              />
            </div>
            <div style={{ background: 'var(--near-white)', padding: '6px 10px', border: '1px solid var(--border)' }}>
              <span className="lbl">Line Total</span>
              <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--black)', paddingTop: '2px' }}>
                {lineTotal ? `${currSymbol(currency)}${fmtNum(lineTotal)}` : '—'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
