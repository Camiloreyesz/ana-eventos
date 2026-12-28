// Encuesta anónima "¿Cómo nos conociste?": guarda solo lo necesario para sumar.
// Cada respuesta es una marca vacía cuyo nombre dice día, origen, edad, sexo y si vino
// de la tarjeta o de la página. No se guarda IP, navegador, hora ni código de visitante,
// y nada de eso se escribe en los registros. (Una marca por respuesta, en vez de un
// contador, evita perder respuestas que llegan al mismo tiempo.)
//
// POST /api/encuesta                      guarda una respuesta
// GET  /api/encuesta?desde=…&hasta=…      totales por día (requiere clave; aquí solo está su huella)
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { getDeployStore, getStore } from '@netlify/blobs';
import type { Config, Context } from '@netlify/functions';
import { EDADES, ORIGENES, SEXOS } from '../../src/lib/encuesta';

const CLAVE_SHA256 = 'f584f61abf4a983f06961137e96a08da0408552f4f21e682551a8467caff64c4';
const DESDE = ['tarjeta', 'pagina'];
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

// Netlify devuelve el "+" de los nombres como espacio ("55+" llega como "55 "): se recupera el valor original.
const VALORES = new Map(
  [...ORIGENES.map((o) => o[0]), ...EDADES, ...SEXOS.map((o) => o[0]), ...DESDE].map((v) => [v.replaceAll('+', ' '), v]),
);
const original = (v: string) => VALORES.get(v.replaceAll('+', ' ')) ?? v;

// Las versiones de prueba usan su propio almacén para no mezclar datos con los reales.
const almacen = (context: Context) =>
  context.deploy?.context === 'production'
    ? getStore({ name: 'encuesta', consistency: 'strong' })
    : getDeployStore({ name: 'encuesta' });

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

function autorizado(req: Request) {
  const clave = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  return timingSafeEqual(createHash('sha256').update(clave).digest(), Buffer.from(CLAVE_SHA256, 'hex'));
}

async function guardar(req: Request, context: Context) {
  const url = new URL(req.url);
  const origin = req.headers.get('origin');
  if (origin && origin !== url.origin) return json({ error: 'origen no permitido' }, 403);

  const d = new URLSearchParams((await req.text()).slice(0, 2000));
  const ok = json({ ok: true });
  if (d.get('sitio-web')) return ok; // trampa para programas automáticos

  const [origen, edad, sexo, desde] = ['origen', 'edad', 'sexo', 'desde'].map((k) => d.get(k) || '');
  const valida =
    ORIGENES.some((o) => o[0] === origen) && EDADES.includes(edad) &&
    SEXOS.some((s) => s[0] === sexo) && DESDE.includes(desde);
  if (!valida) return json({ error: 'respuesta incompleta' }, 400);

  const dia = new Date(Date.now() - 5 * 36e5).toISOString().slice(0, 10); // Bogotá
  await almacen(context).set(`${dia}/${[origen, edad, sexo, desde].join('|')}/${randomUUID()}`, '1');

  // Sin JavaScript, el formulario navega: se lleva a la persona a la página de gracias.
  if ((req.headers.get('accept') || '').includes('text/html')) {
    const destino = d.get('idioma') === 'en' ? '/en/survey/?gracias=1' : '/es/encuesta/?gracias=1';
    return new Response(null, { status: 303, headers: { Location: destino } });
  }
  return ok;
}

async function totales(req: Request, context: Context) {
  if (!autorizado(req)) return json({ error: 'no autorizado' }, 401);
  const q = new URL(req.url).searchParams;
  const ini = q.get('desde') || '0000-01-01';
  const fin = q.get('hasta') || '9999-12-31';
  if (!FECHA.test(ini) || !FECHA.test(fin)) return json({ error: 'fechas AAAA-MM-DD' }, 400);

  const suma = () => ({}) as Record<string, number>;
  const r = { desde: ini, hasta: fin, total: 0, por_dia: suma(), origen: suma(), edad: suma(), sexo: suma(), via: suma(), combinaciones: suma() };
  const mas = (o: Record<string, number>, k: string) => { o[k] = (o[k] || 0) + 1; };
  const { blobs } = await almacen(context).list();
  for (const { key } of blobs) {
    const [dia, combo] = key.split('/');
    if (dia < ini || dia > fin) continue;
    const [origen, edad, sexo, via] = combo.split('|').map(original);
    r.total++;
    mas(r.por_dia, dia); mas(r.origen, origen); mas(r.edad, edad); mas(r.sexo, sexo); mas(r.via, via);
    mas(r.combinaciones, [sexo, edad, origen].join(', '));
  }
  return json(r);
}

export default async (req: Request, context: Context) =>
  req.method === 'POST' ? guardar(req, context) : totales(req, context);

export const config: Config = {
  path: '/api/encuesta',
  method: ['GET', 'POST'],
  rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 20 },
};
