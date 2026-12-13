const request = require('supertest');
const { createApp } = require('../../src/app');
const { PedidoRepositorio } = require('../../src/repositories/PedidoRepositorio');
const { InMemoryPasarelaPago } = require('../../src/services/InMemoryPasarelaPago');
const { fixedClock } = require('../../src/clock');
const { EstadoPedido, MetodoPago } = require('../../src/domain/estados');

describe('HU-08 · PATCH /orders/:id/response (Pruebas HTTP)', () => {
    function buildApp(creadoEnIso = '2026-12-12T20:00:00.000Z')
    {
        const clock = fixedClock(creadoEnIso);
        const pedidos = new PedidoRepositorio([
            {
                id_pedido: 'PED-01',
                id_cliente: 'CLI-01',
                id_restaurante: 'RES-01',
                estado: EstadoPedido.PENDIENTE_ACEPTACION,
                importe_total: 30,
                metodo_pago: MetodoPago.BIZUM,
                creado_en: creadoEnIso,
            },
        ]);
        const pasarelaPago = new InMemoryPasarelaPago();
        const app = createApp({ pedidos, pasarelaPago, clock });
        return { app, clock, pedidos, pasarelaPago };
    }

    test('200 OK · Acepta el pedido dentro de los 5 min', async () => {
        const { app, clock } = buildApp();
        clock.advanceSeconds(120);

        const res = await request(app)
            .patch('/orders/PED-01/response')
            .send({ id_restaurante: 'RES-01', aceptado: true });

        expect(res.status).toBe(200);
        expect(res.body.estado).toBe('ACEPTADO');
    });

    test('409 Conflict · Expira tras 5 min, cancela y reembolsa', async () => {
        const { app, clock, pedidos, pasarelaPago } = buildApp();
        clock.advanceSeconds(301);

        const res = await request(app)
            .patch('/orders/PED-01/response')
            .send({ id_restaurante: 'RES-01', aceptado: true });

        expect(res.status).toBe(409);
        expect(res.body.reason).toBe('El plazo de 5 minutos para aceptar el pedido ha expirado');
        expect(pedidos.findById('PED-01').estado).toBe(EstadoPedido.CANCELADO);
        expect(pasarelaPago.reembolsos).toHaveLength(1);
    });

    test('404 Not Found · Devuelve 404 si el pedido no existe', async () => {
        const { app } = buildApp();

        const res = await request(app)
            .patch('/orders/PED-999/response')
            .send({ id_restaurante: 'RES-01', aceptado: true });

        expect(res.status).toBe(404);
        expect(res.body.reason).toBe('Pedido no encontrado');
    });

    test('400 Bad Request · Devuelve 400 si faltan datos obligatorios', async () => {
        const { app } = buildApp();

        const res = await request(app)
            .patch('/orders/PED-01/response')
            .send({ id_restaurante: 'RES-01' });

        expect(res.status).toBe(400);
    });
});
