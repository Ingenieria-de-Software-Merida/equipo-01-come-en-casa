const request = require('supertest');
const { createApp } = require('../../src/app');
const { RepartoRepositorio } = require('../../src/repositories/RepartoRepositorio');
const { RepartidorRepositorio } = require('../../src/repositories/RepartidorRepositorio');
const { InMemoryRepository } = require('../../src/repositories/InMemoryRepository');
const { fixedClock } = require('../../src/clock');
const { EstadoReparto } = require('../../src/domain/Reparto');

describe('HU-12 · POST /deliveries/:id/accept (Pruebas HTTP)', () => {
    function buildApp(clockIso = '2026-12-12T19:00:00.000Z')
    {
        const clock = fixedClock(clockIso);
        const repartos = new RepartoRepositorio([
            {
                id_reparto: 'RPT-01',
                id_pedido: 'PED-03',
                id_repartidor: 'REP-01',
                estado: EstadoReparto.OFERTADO,
                ofrecido_en: clock.nowIso(),
            },
        ]);
        const repartidores = new RepartidorRepositorio([
            {
                id_repartidor: 'REP-01',
                nombre: 'Marta Sánchez',
                disponible: true,
                prioridad: 2,
                rechazos_consecutivos: 2,
            },
            {
                id_repartidor: 'REP-02',
                nombre: 'Diego Martín',
                disponible: true,
                prioridad: 2,
                rechazos_consecutivos: 0,
            },
        ]);
        const pedidos = new InMemoryRepository([
            {
                id: 'PED-03',
                id_pedido: 'PED-03',
                id_repartidor: null,
            },
        ]);

        const app = createApp({ repartos, repartidores, pedidos, clock });
        return { app, clock, repartos, repartidores, pedidos };
    }

    test('200 OK · Acepta la oferta dentro de los 60 s, asigna pedido y resetea rechazos', async () => {
        const { app, clock, repartidores, pedidos } = buildApp();
        clock.advanceSeconds(60);

        const res = await request(app)
            .post('/deliveries/RPT-01/accept')
            .send({ id_repartidor: 'REP-01' });

        expect(res.status).toBe(200);
        expect(res.body.reparto.estado).toBe(EstadoReparto.ACEPTADO);
        expect(repartidores.findById('REP-01').rechazos_consecutivos).toBe(0);
        expect(pedidos.findById('PED-03').id_repartidor).toBe('REP-01');
    });

    test('409 Conflict · Expira a los 61 s, penaliza/registra rechazo y reasigna al siguiente', async () => {
        const { app, clock, repartos, repartidores } = buildApp();
        clock.advanceSeconds(61);

        const res = await request(app)
            .post('/deliveries/RPT-01/accept')
            .send({ id_repartidor: 'REP-01' });

        expect(res.status).toBe(409);
        expect(res.body.reason).toBe('El plazo de 60 segundos para aceptar la oferta ha expirado');
        expect(repartos.findById('RPT-01').estado).toBe(EstadoReparto.EXPIRADO);
        expect(repartidores.findById('REP-01').rechazos_consecutivos).toBe(3);

        const pendientes = repartos.findOfertasPendientes();
        expect(pendientes).toHaveLength(1);
        expect(pendientes[0].id_repartidor).toBe('REP-02');
    });

    test('404 Not Found · Devuelve 404 si la oferta no existe', async () => {
        const { app } = buildApp();

        const res = await request(app)
            .post('/deliveries/RPT-999/accept')
            .send({ id_repartidor: 'REP-01' });

        expect(res.status).toBe(404);
        expect(res.body.reason).toBe('Oferta de reparto no encontrada');
    });

    test('400 Bad Request · Devuelve 400 si el JSON es inválido', async () => {
        const { app } = buildApp();

        const res = await request(app)
            .post('/deliveries/RPT-01/accept')
            .set('Content-Type', 'application/json')
            .send('{invalido');

        expect(res.status).toBe(400);
    });
});
