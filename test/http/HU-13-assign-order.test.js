const request = require('supertest');
const { createApp } = require('../../src/app');
const { fixedClock } = require('../../src/clock');
const { EstadoPedido, EstadoReparto } = require('../../src/domain/estados');
const { RepartidorRepositorio } = require('../../src/repositories/RepartidorRepositorio');
const { RepartoRepositorio } = require('../../src/repositories/RepartoRepositorio');
const { PedidoRepositorio } = require('../../src/repositories/PedidoRepositorio');
const { InMemoryPasarelaPago } = require('../../src/services/InMemoryPasarelaPago');
const { InMemoryNotificaciones } = require('../../src/services/InMemoryNotificaciones');

describe('HU-13 · Asignación y reasignación de pedido (Pruebas HTTP)', () => {
    function buildApp({
        clockIso = '2026-12-15T12:00:00.000Z',
        pedidosData = [
            {
                id_pedido: 'PED-10',
                id_cliente: 'CLI-01',
                id_restaurante: 'RES-01',
                estado: EstadoPedido.EN_PREPARACION,
                importe_total: 25,
                creado_en: '2026-12-15T12:00:00.000Z',
            },
        ],
        repartidoresData = [
            { id_repartidor: 'REP-01', disponible: true, prioridad: 2, rechazos_consecutivos: 0, valoracion_media: 4.5, distancia_km: 1.2 },
            { id_repartidor: 'REP-02', disponible: true, prioridad: 2, rechazos_consecutivos: 0, valoracion_media: 4.8, distancia_km: 3.5 },
        ],
        repartosData = [],
    } = {}) {
        const clock = fixedClock(clockIso);
        const pedidos = new PedidoRepositorio(pedidosData);
        const repartidores = new RepartidorRepositorio(repartidoresData);
        const repartos = new RepartoRepositorio(repartosData);
        const pasarelaPago = new InMemoryPasarelaPago();
        const notificaciones = new InMemoryNotificaciones();

        const app = createApp({ pedidos, repartidores, repartos, pasarelaPago, notificaciones, clock });
        return { app, clock, pedidos, repartidores, repartos, pasarelaPago, notificaciones };
    }

    test('HU-13 CA1 · 200 asigna al repartidor mejor situado', async () => {
        const { app } = buildApp();
        const res = await request(app).post('/deliveries/assign').send({ id_pedido: 'PED-10' });

        expect(res.status).toBe(200);
        expect(res.body.id_repartidor).toBe('REP-01');
        expect(res.body.estado).toBe(EstadoReparto.OFERTADO);
    });

    test('HU-13 CA1 · 200 reasigna al siguiente repartidor tras rechazo previo', async () => {
        const { app } = buildApp({
            repartosData: [
                { id_reparto: 'R-1', id_pedido: 'PED-10', id_repartidor: 'REP-01', estado: EstadoReparto.RECHAZADO },
            ],
        });
        const res = await request(app).post('/deliveries/assign').send({ id_pedido: 'PED-10' });

        expect(res.status).toBe(200);
        expect(res.body.id_repartidor).toBe('REP-02');
    });

    test('HU-13 · 400 cuando falta id_pedido', async () => {
        const { app } = buildApp();
        const res = await request(app).post('/deliveries/assign').send({});

        expect(res.status).toBe(400);
        expect(typeof res.body.reason).toBe('string');
    });

    test('HU-13 · 404 cuando el pedido no existe', async () => {
        const { app } = buildApp({ pedidosData: [] });
        const res = await request(app).post('/deliveries/assign').send({ id_pedido: 'PED-999' });

        expect(res.status).toBe(404);
        expect(typeof res.body.reason).toBe('string');
    });

    test('HU-13 · 409 cuando el pedido no está en EN_PREPARACION', async () => {
        const { app } = buildApp({
            pedidosData: [
                {
                    id_pedido: 'PED-10',
                    id_cliente: 'CLI-01',
                    id_restaurante: 'RES-01',
                    estado: EstadoPedido.CANCELADO,
                    importe_total: 25,
                    creado_en: '2026-12-15T12:00:00.000Z',
                },
            ],
        });
        const res = await request(app).post('/deliveries/assign').send({ id_pedido: 'PED-10' });

        expect(res.status).toBe(409);
        expect(typeof res.body.reason).toBe('string');
    });

    test('HU-13 CA3 · 409 cancela, reembolsa y responde con motivo sin repartidores tras 15 min', async () => {
        const { app, clock, pedidos, pasarelaPago } = buildApp({ repartidoresData: [] });
        clock.advanceSeconds(15 * 60);

        const res = await request(app).post('/deliveries/assign').send({ id_pedido: 'PED-10' });

        expect(res.status).toBe(409);
        expect(typeof res.body.reason).toBe('string');
        expect(pedidos.findById('PED-10').estado).toBe(EstadoPedido.CANCELADO);
        expect(pasarelaPago.reembolsos).toHaveLength(1);
    });
});
