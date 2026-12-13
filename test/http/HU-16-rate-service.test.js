const request = require('supertest');
const { createApp } = require('../../src/app');
const { ValoracionRepositorio } = require('../../src/repositories/ValoracionRepositorio');
const { PedidoRepositorio } = require('../../src/repositories/PedidoRepositorio');
const { RepartidorRepositorio } = require('../../src/repositories/RepartidorRepositorio');
const { fixedClock } = require('../../src/clock');
const { EstadoPedido } = require('../../src/domain/estados');

describe('HU-16 · POST /ratings y PATCH /ratings/:id (Pruebas HTTP)', () => {
    function buildApp(horaIso = '2026-12-12T20:00:00.000Z')
    {
        const clock = fixedClock(horaIso);
        const valoraciones = new ValoracionRepositorio();
        const pedidos = new PedidoRepositorio([
            {
                id_pedido: 'PED-01',
                id_cliente: 'CLI-01',
                id_restaurante: 'RES-01',
                id_repartidor: 'REP-01',
                estado: EstadoPedido.ENTREGADO,
                entregado_en: horaIso,
            },
        ]);
        const repartidores = new RepartidorRepositorio([
            { id_repartidor: 'REP-01', nombre: 'Marta Sánchez' },
        ]);
        const app = createApp({ valoraciones, pedidos, repartidores, clock });
        return { app, clock, repartidores };
    }

    test('201 Created y 200 OK · Crea valoración con propina y permite editarla antes de 24 h', async () => {
        const { app, clock, repartidores } = buildApp();

        const crearRes = await request(app)
            .post('/ratings')
            .send({
                id_pedido: 'PED-01',
                id_cliente: 'CLI-01',
                puntuacion_restaurante: 4,
                puntuacion_repartidor: 5,
                propina: 4,
            });

        expect(crearRes.status).toBe(201);
        expect(repartidores.findById('REP-01').propinas_recibidas).toBe(4);

        clock.advanceSeconds(3600);
        const editRes = await request(app)
            .patch(`/ratings/${crearRes.body.id_valoracion}`)
            .send({ id_cliente: 'CLI-01', puntuacion_restaurante: 5 });

        expect(editRes.status).toBe(200);
        expect(editRes.body.puntuacion_restaurante).toBe(5);
    });

    test('409 Conflict · Rechaza editar valoración pasadas 24 h', async () => {
        const { app, clock } = buildApp();

        const crearRes = await request(app)
            .post('/ratings')
            .send({
                id_pedido: 'PED-01',
                id_cliente: 'CLI-01',
                puntuacion_restaurante: 4,
                puntuacion_repartidor: 5,
            });

        clock.advanceSeconds(86401);
        const editRes = await request(app)
            .patch(`/ratings/${crearRes.body.id_valoracion}`)
            .send({ id_cliente: 'CLI-01', puntuacion_restaurante: 5 });

        expect(editRes.status).toBe(409);
        expect(editRes.body.reason).toBe('El plazo de 24 horas para modificar la valoración ha expirado');
    });

    test('400 Bad Request · Rechaza puntuación fuera de rango 1..5', async () => {
        const { app } = buildApp();

        const res = await request(app)
            .post('/ratings')
            .send({
                id_pedido: 'PED-01',
                id_cliente: 'CLI-01',
                puntuacion_restaurante: 6,
                puntuacion_repartidor: 5,
            });

        expect(res.status).toBe(400);
        expect(res.body.reason).toBe('La puntuación debe estar entre 1 y 5 estrellas');
    });
});
