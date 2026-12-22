// Endpoint del formulario de contacto: crea un lead en el CRM de Odoo.
//
// Consumidores (nov 2026): el formulario de la infografia en jornada/index.html
// (nombre, telefono, correo y, en "reto", que pidio y el tamano de la empresa)
// y, hasta que se retiro en dic 2026, el registro al webinar en webinar/index.html (ademas empresa, y en "reto"
// puesto, rango de personas y consentimiento; manda tambien "campana" y
// "empleados" para que el lead lleve origen y etiquetas, ver CAMPANAS). Escribe en el CRM de produccion: si cambias los campos de CAMPOS,
// revisa tambien ese formulario.

const { clientIp, verificarCuota, rechazarPorCuota, aplicarCors } = require('./_ratelimit.js');

const HUMAN_FALLBACK = 'No pudimos registrar tu mensaje. Escríbenos a contacto@appunto.mx o por WhatsApp.';

// Limites de longitud: sin ellos, un solo POST puede meter megabytes de basura
// en el CRM y dejarlo inservible para el equipo comercial.
const CAMPOS = {
    nombre:   { max: 120,  requerido: true },
    empresa:  { max: 120,  requerido: false },
    email:    { max: 200,  requerido: true },
    telefono: { max: 40,   requerido: false },
    reto:     { max: 4000, requerido: true },
};

// Deliberadamente laxa: valida la forma, no la existencia del buzon. Una regex
// estricta rechaza direcciones validas y pierde leads reales, que es peor que
// dejar pasar una mal escrita.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Campanas que pueden etiquetar su lead en Odoo. El navegador solo manda la
// clave de la campana y el rango de empleados; los nombres del origen y de las
// etiquetas viven aqui, en una lista cerrada, para que nadie pueda crear
// etiquetas u origenes arbitrarios en el CRM de produccion con un POST.
// Origen = crm.lead.source_id (utm.source); etiquetas = crm.lead.tag_ids.
// Si no existen en Odoo, se crean la primera vez.
const CAMPANAS = {
    'webinar-reforma-laboral-2027': {
        origen: 'Webinar',
        etiquetas: ['Webinar Reforma Laboral 2027'],
        empleados: ['1-10', '11-50', '51-200', '201+'],
    },
};

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

// crm.lead.description es un campo Html en las versiones actuales de Odoo, y
// lo que llega aqui lo escribe un desconocido. Odoo sanitiza por su cuenta,
// asi que esto es defensa en profundidad: no se anade markup propio para no
// cambiar como se ve el lead en el back office del equipo comercial.
function escaparHtml(texto) {
    return texto.replace(/[&<>"']/g, c => ESCAPES[c]);
}

function limpiarCampos(body) {
    const datos = {};

    for (const [campo, regla] of Object.entries(CAMPOS)) {
        const bruto = body[campo];

        if (bruto === undefined || bruto === null || bruto === '') {
            if (regla.requerido) return { error: 'Falta un campo obligatorio.' };
            datos[campo] = '';
            continue;
        }
        if (typeof bruto !== 'string') return { error: 'Hay un campo con un formato inesperado.' };

        const valor = bruto.trim();
        if (regla.requerido && valor.length === 0) return { error: 'Falta un campo obligatorio.' };
        if (valor.length > regla.max) {
            return { error: `El campo "${campo}" supera los ${regla.max} caracteres.` };
        }
        datos[campo] = valor;
    }

    if (!EMAIL_RE.test(datos.email)) return { error: 'El correo no tiene un formato válido.' };

    // Campana opcional. Una clave desconocida no rompe el envio: el lead se
    // crea igual, solo que sin origen ni etiquetas.
    const campana = typeof body.campana === 'string' ? CAMPANAS[body.campana] : undefined;
    if (campana) {
        datos.campana = campana;
        datos.empleados = campana.empleados.includes(body.empleados) ? body.empleados : '';
    }
    return { datos };
}

// Llamada execute_kw a Odoo. Devuelve result o lanza si Odoo responde error.
async function odoo(ODOO_URL, ODOO_DB, uid, ODOO_API_KEY, modelo, metodo, args, kwargs) {
    const r = await fetch(`${ODOO_URL}/jsonrpc`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            jsonrpc: '2.0',
            method: 'call',
            params: { service: 'object', method: 'execute_kw', args: [ODOO_DB, uid, ODOO_API_KEY, modelo, metodo, args, kwargs || {}] },
        }),
    });
    if (!r.ok) throw new Error(`Odoo ${modelo}.${metodo} HTTP ${r.status}`);
    const d = await r.json();
    if (d.error) throw new Error(`Odoo ${modelo}.${metodo}: ${JSON.stringify(d.error).slice(0, 300)}`);
    return d.result;
}

// Busca un registro por nombre exacto y, si no existe, lo crea. Devuelve su id.
async function buscarOCrear(conn, modelo, nombre) {
    const hallados = await odoo(...conn, modelo, 'search', [[['name', '=', nombre]]], { limit: 1 });
    if (Array.isArray(hallados) && hallados.length) return hallados[0];
    const id = await odoo(...conn, modelo, 'create', [{ name: nombre }]);
    if (typeof id !== 'number') throw new Error(`Odoo ${modelo}.create sin id`);
    return id;
}

// Origen y etiquetas de la campana. Es de mejor esfuerzo: si algo falla, el
// lead se crea sin ellos, porque perder el registro seria peor que perder la
// etiqueta (el texto de "reto" trae la misma informacion).
async function camposDeCampana(conn, campana, empleados) {
    const extra = {};
    try {
        extra.source_id = await buscarOCrear(conn, 'utm.source', campana.origen);
    } catch (e) {
        console.error('Origen de campana no asignado:', e.message);
    }
    try {
        const nombres = campana.etiquetas.concat(empleados ? ['Empleados ' + empleados] : []);
        const ids = [];
        for (const n of nombres) ids.push(await buscarOCrear(conn, 'crm.tag', n));
        extra.tag_ids = [[6, 0, ids]];
    } catch (e) {
        console.error('Etiquetas de campana no asignadas:', e.message);
    }
    return extra;
}

module.exports = async function handler(req, res) {
    if (!aplicarCors(req, res)) return;

    const ip = clientIp(req);

    // Cuota de intentos: se cobra en cuanto entra la peticion, valida o no.
    // Es holgada, para no estorbar a quien se equivoca al escribir, pero le
    // pone techo al bucle de peticiones basura, que factura invocaciones de
    // Vercel aunque nunca llegue al CRM.
    const intentos = await verificarCuota(ip, 'contact-intentos');
    if (!intentos.ok) {
        return rechazarPorCuota(res, intentos, ip, `Demasiados intentos seguidos. ${HUMAN_FALLBACK}`);
    }

    const ODOO_URL     = process.env.ODOO_URL;
    const ODOO_DB      = process.env.ODOO_DB;
    const ODOO_USER    = process.env.ODOO_USER;
    const ODOO_API_KEY = process.env.ODOO_API_KEY;

    if (!ODOO_URL || !ODOO_DB || !ODOO_USER || !ODOO_API_KEY) {
        console.error('Faltan variables de entorno de Odoo');
        return res.status(500).json({ error: HUMAN_FALLBACK });
    }

    // Validar ANTES de cobrar la cuota de envios. Son solo 3 por hora: si se
    // cobrara antes, tres erratas seguidas al escribir el correo dejarian a esa
    // persona sin poder escribir durante una hora, y el lead se pierde. Un
    // envio invalido no llega al CRM, asi que no hay nada que racionar.
    const { datos, error } = limpiarCampos(req.body || {});
    if (error) return res.status(400).json({ error });

    const cuota = await verificarCuota(ip, 'contact');
    if (!cuota.ok) {
        const mensaje = cuota.etiqueta === 'global'
            ? `Estamos recibiendo muchos mensajes ahora mismo. ${HUMAN_FALLBACK}`
            : 'Ya recibimos tus mensajes anteriores y te vamos a responder. Si es urgente, escríbenos a contacto@appunto.mx o por WhatsApp.';
        return rechazarPorCuota(res, cuota, ip, mensaje);
    }

    const { nombre, empresa, email, telefono, reto, campana, empleados } = datos;

    try {
        // ── 1. Autenticar vía JSON-RPC con API key ────────────────────────────
        const authRes = await fetch(`${ODOO_URL}/jsonrpc`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                jsonrpc: '2.0',
                method: 'call',
                params: {
                    service: 'common',
                    method: 'authenticate',
                    args: [ODOO_DB, ODOO_USER, ODOO_API_KEY, {}],
                },
            }),
        });

        if (!authRes.ok) {
            console.error('Odoo auth HTTP', authRes.status);
            return res.status(502).json({ error: HUMAN_FALLBACK });
        }

        const authData = await authRes.json();
        const uid = authData.result;
        if (!uid) {
            // El detalle va al log, no al cliente: los mensajes de error no
            // tienen por que revelar que hay detras del endpoint.
            console.error('Odoo auth failed:', JSON.stringify(authData));
            return res.status(502).json({ error: HUMAN_FALLBACK });
        }

        // ── 2. Origen y etiquetas, solo si el formulario es de una campana ─────
        const extra = campana
            ? await camposDeCampana([ODOO_URL, ODOO_DB, uid, ODOO_API_KEY], campana, empleados)
            : {};

        // ── 3. Crear el lead en CRM vía execute_kw ────────────────────────────
        const leadRes = await fetch(`${ODOO_URL}/jsonrpc`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                jsonrpc: '2.0',
                method: 'call',
                params: {
                    service: 'object',
                    method: 'execute_kw',
                    args: [
                        ODOO_DB,
                        uid,
                        ODOO_API_KEY,
                        'crm.lead',
                        'create',
                        [{
                            name:         `${nombre}${empresa ? ' — ' + empresa : ''}`,
                            contact_name: nombre,
                            email_from:   email,
                            phone:        telefono,
                            partner_name: empresa,
                            type:         'opportunity',
                            description:  `Reto principal:\n${escaparHtml(reto)}`,
                            ...extra,
                        }],
                    ],
                },
            }),
        });

        if (!leadRes.ok) {
            console.error('Odoo create lead HTTP', leadRes.status);
            return res.status(502).json({ error: HUMAN_FALLBACK });
        }

        const leadData = await leadRes.json();
        if (leadData.error || !leadData.result) {
            // Sin un id de lead no se puede prometer que llego: confirmar un
            // registro que no existe hace que nadie vuelva a insistir.
            console.error('Odoo create lead sin resultado:', JSON.stringify(leadData).slice(0, 500));
            return res.status(502).json({ error: HUMAN_FALLBACK });
        }

        return res.status(200).json({ success: true, leadId: leadData.result });

    } catch (err) {
        console.error('Error inesperado:', err);
        return res.status(500).json({ error: HUMAN_FALLBACK });
    }
};
