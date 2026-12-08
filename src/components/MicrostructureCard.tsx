import React, { useEffect, useRef } from 'react';
import { ComputedProcess } from '../engine/types';

interface MicrostructureCardProps {
  calc: ComputedProcess;
  onInspect: (key: string) => void;
}

export const MicrostructureCard: React.FC<MicrostructureCardProps> = ({ calc, onInspect }) => {
  const hccCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sandCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const mulberry32 = (seed: number) => () => {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const drawHCC = (cv: HTMLCanvasElement | null) => {
      if (!cv) return;
      const ctx = cv.getContext('2d');
      if (!ctx) return;
      const W = cv.width;
      const H = cv.height;
      const rand = mulberry32(4201);

      ctx.fillStyle = '#15110e';
      ctx.fillRect(0, 0, W, H);

      const chillW = W * 0.26;
      const colW = W * 0.54;
      const drossX = chillW + colW;

      for (let i = 0; i < 150; i++) {
        const cx = rand() * chillW;
        const cy = rand() * H;
        const r = 4.5 + rand() * 5.5;
        const shade = Math.floor(165 + rand() * 55);
        ctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.54)}, ${Math.floor(shade * 0.32)})`;
        ctx.beginPath();
        const sides = 5 + Math.floor(rand() * 3);
        for (let s = 0; s < sides; s++) {
          const a = (s / sides) * Math.PI * 2 + rand() * 0.35;
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(24, 14, 8, 0.55)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      const rows = 15;
      const rowH = H / rows;
      for (let r = 0; r < rows; r++) {
        const y0 = r * rowH;
        const jitter = (rand() - 0.5) * 4;
        const shade = Math.floor(140 + rand() * 68);
        const grad = ctx.createLinearGradient(chillW, y0, drossX, y0);
        grad.addColorStop(0, `rgb(${shade + 15}, ${Math.floor(shade * 0.56)}, ${Math.floor(shade * 0.33)})`);
        grad.addColorStop(1, `rgb(${shade - 15}, ${Math.floor(shade * 0.48)}, ${Math.floor(shade * 0.27)})`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(chillW, y0);
        ctx.lineTo(drossX, y0 + jitter);
        ctx.lineTo(drossX, y0 + rowH + jitter);
        ctx.lineTo(chillW, y0 + rowH);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(24, 14, 8, 0.65)';
        ctx.lineWidth = 1.0;
        ctx.stroke();
      }

      ctx.fillStyle = '#3f342c';
      ctx.fillRect(drossX, 0, W - drossX, H);
      for (let i = 0; i < 65; i++) {
        const ix = drossX + 3 + rand() * (W - drossX - 6);
        const iy = rand() * H;
        ctx.fillStyle = rand() > 0.45 ? '#181513' : '#7a6352';
        ctx.beginPath();
        ctx.arc(ix, iy, 1.5 + rand() * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.strokeStyle = '#f4f4f6';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(drossX, 0);
      ctx.lineTo(drossX, H);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = 'rgba(9, 9, 11, 0.82)';
      ctx.fillRect(4, H - 22, chillW - 6, 18);
      ctx.fillRect(chillW + 4, H - 22, colW - 8, 18);
      ctx.fillRect(drossX + 3, H - 22, W - drossX - 6, 18);
      ctx.fillStyle = '#f4f4f6';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('CHILL OD', 8, H - 10);
      ctx.fillText('DENSE COLUMNAR (G-COMPACTED)', chillW + 8, H - 10);
      ctx.fillStyle = '#ea915e';
      ctx.fillText('BORED', drossX + 7, H - 10);
    };

    const drawSand = (cv: HTMLCanvasElement | null) => {
      if (!cv) return;
      const ctx = cv.getContext('2d');
      if (!ctx) return;
      const W = cv.width;
      const H = cv.height;
      const rand = mulberry32(8813);

      ctx.fillStyle = '#1d1612';
      ctx.fillRect(0, 0, W, H);

      for (let i = 0; i < 42; i++) {
        const cx = rand() * W;
        const cy = rand() * H;
        const r = 18 + rand() * 22;
        const shade = Math.floor(130 + rand() * 65);
        ctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.50)}, ${Math.floor(shade * 0.30)})`;
        ctx.beginPath();
        const sides = 6;
        for (let s = 0; s < sides; s++) {
          const a = (s / sides) * Math.PI * 2 + rand() * 0.4;
          const px = cx + Math.cos(a) * r;
          const py = cy + Math.sin(a) * r;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(20, 12, 8, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      for (let i = 0; i < 24; i++) {
        const px = 14 + rand() * (W - 28);
        const py = 12 + rand() * (H - 36);
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.ellipse(px, py, 2.5 + rand() * 5.2, 2 + rand() * 3.8, rand() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(9, 9, 11, 0.84)';
      ctx.fillRect(6, H - 22, W - 12, 18);
      ctx.fillStyle = '#fda4af';
      ctx.font = 'bold 10px monospace';
      ctx.fillText('COARSE GRAINS + SHRINKAGE POROSITY (1 G GRAVITY)', 12, H - 10);
    };

    drawHCC(hccCanvasRef.current);
    drawSand(sandCanvasRef.current);
  }, [calc.gfOd]);

  return (
    <div className="surface-card" data-inspect="microstructure" onClick={() => onInspect('microstructure')} style={{ cursor: 'pointer' }}>
      <div className="surface-head">
        <div>
          <div className="eyebrow">Schematic Metallographic Model · ASM Vol. 9 &amp; 15</div>
          <h3 style={{ marginTop: '0.18rem' }}>Microstructure &amp; Grain Refinement Comparison</h3>
        </div>
      </div>

      <div className="two-col" style={{ gap: '1rem' }}>
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink)', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span className="status-dot-sm ok" />
            HCC ({calc.gfOd.toFixed(0)} G) — Directional Rapid Chill + ID Boring
          </div>
          <canvas
            ref={hccCanvasRef}
            width={360}
            height={150}
            style={{ width: '100%', height: 'auto', borderRadius: '8px', border: '1px solid var(--border)', display: 'block' }}
          />
          <p className="hint-text">
            Radial compaction ({calc.centrifugalPressureKpa.toFixed(1)} kPa) eliminates shrinkage voids and forces light oxides into the inner bore skin removed by boring.
          </p>
        </div>
        <div>
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-dim)', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <span className="status-dot-sm warn" />
            Static Sand Casting (1 G) — Slow Isotropic Cooling
          </div>
          <canvas
            ref={sandCanvasRef}
            width={360}
            height={150}
            style={{ width: '100%', height: 'auto', borderRadius: '8px', border: '1px solid var(--border)', display: 'block' }}
          />
          <p className="hint-text">
            Slow silica-sand cooling yields coarse dendrites and interdendritic shrinkage/gas pores, reducing internal water-pressure durability.
          </p>
        </div>
      </div>
    </div>
  );
};
