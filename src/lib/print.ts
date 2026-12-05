import { DESIGN_MM, canvasOf, type Practice } from '../practice';
import { stitch } from '../stitches/library';
import { svgPathToOps } from './svgpath';

// Las fuentes estándar de PDF solo traen Latin-1: lo demás se sustituye
const latin1 = (s: string) =>
  s
    .normalize('NFC')
    .replace(/[–—]/g, '-')
    .replace(/[^ -ÿ]/g, '?');

/**
 * El dibujo de una práctica a tamaño real (A4), para calcarlo o imprimirlo en estabilizador:
 * contorno fino, el bastidor como referencia, una regla para comprobar la escala y la lista de colores.
 */
export async function tracePdf(p: Practice, sizeMm = DESIGN_MM): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const cv = canvasOf(p);
  const k = sizeMm / cv.w;
  const hMm = cv.h * k;
  if (sizeMm > 186 || hMm > 200)
    throw new Error(`el dibujo mide ${fmt(sizeMm / 10)} × ${fmt(hMm / 10)} cm y no cabe en un A4 a tamaño real. Reduce el tamaño en Editar o imprime el original.`);
  const cx = 105;
  const cy = 112;
  const ox = cx - sizeMm / 2;
  const oy = cy - hMm / 2;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(30);
  doc.text(latin1(p.name), 14, 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90);
  doc.text(
    latin1(`Dibujo de ${fmt(sizeMm / 10)} × ${fmt(hMm / 10)} cm. Imprime al 100 % (tamaño real, sin «ajustar a la página») y comprueba la regla.`),
    14,
    25,
    { maxWidth: 182 },
  );

  // bastidor de referencia
  // el bastidor solo se dibuja si cabe en la hoja
  const hoop = [150, 200].find((d) => Math.max(sizeMm, hMm) + 40 <= d) ?? 0;
  if (hoop) {
    doc.setDrawColor(200);
    doc.setLineWidth(0.3);
    doc.setLineDashPattern([2, 2], 0);
    doc.circle(cx, cy, hoop / 2);
    doc.setLineDashPattern([], 0);
    doc.setFontSize(7);
    doc.setTextColor(170);
    doc.text(latin1(`bastidor de ${hoop / 10} cm`), cx, cy - hoop / 2 - 1.5, { align: 'center' });
  }

  // el dibujo
  doc.setDrawColor(25);
  doc.setFillColor(25, 25, 25);
  doc.setLineWidth(0.25);
  doc.setLineCap(1);
  doc.setLineJoin(1);
  if (p.raster) doc.addImage(p.raster.image, 'JPEG', ox, oy, sizeMm, hMm, undefined, 'FAST');
  for (const part of p.raster ? [] : p.parts) {
    if (part.kind === 'dot') {
      const [x, y] = part.d.split(' ').map(Number);
      doc.circle(ox + x * k, oy + y * k, 0.45, 'F');
      continue;
    }
    doc.path(svgPathToOps(part.d, k, ox, oy));
    doc.stroke();
    if (part.tie) {
      doc.path(svgPathToOps(part.tie, k, ox, oy));
      doc.stroke();
    }
  }

  // regla de 5 cm
  const ry = cy + Math.max(hoop, hMm) / 2 + 9;
  doc.setDrawColor(40);
  doc.setLineWidth(0.3);
  doc.line(14, ry, 64, ry);
  for (let i = 0; i <= 50; i += 5) doc.line(14 + i, ry, 14 + i, ry - (i % 10 ? 1.5 : 3));
  doc.setFontSize(7);
  doc.setTextColor(60);
  doc.text('5 cm: si no mide 5 cm, revisa la escala de impresión', 68, ry + 0.5);

  // colores y pasos
  let y = ry + 9;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30);
  doc.text('Orden', 14, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  p.steps.forEach((s, i) => {
    if (y > 282) {
      doc.addPage();
      y = 20;
    }
    doc.setFillColor(s.thread.hex);
    doc.setDrawColor(150);
    doc.setLineWidth(0.15);
    doc.roundedRect(14, y - 3, 4, 4, 0.6, 0.6, 'FD');
    doc.setTextColor(30);
    doc.setFontSize(8.5);
    const name = stitch(s.stitch)?.name ?? s.stitch;
    doc.text(latin1(`${i + 1}. ${s.title === name ? name : `${s.title}: ${name}`}, DMC ${s.thread.code} (${s.thread.name}), ${s.strands} hebra${s.strands === 1 ? '' : 's'}`), 20, y);
    y += 5.5;
  });

  doc.setFontSize(7);
  doc.setTextColor(140);
  doc.text('Puntadas · calca con rotulador borrable al agua o lápiz, sin apretar', 14, 290);
  return doc.output('blob');
}

const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
