const request = require('supertest');
const { createApp } = require('../../src/app');
const { fixedClock } = require('../../src/clock');
const { RepartidorRepositorio } = require('../../src/repositories/RepartidorRepositorio');
const { RepartoRepositorio } = require('../../src/repositories/RepartoRepositorio');
const { PedidoRepositorio } = require('../../src/repositories/PedidoRepositorio');
const { InMemoryPasarelaPago } = require('../../src/services/InMemoryPasarelaPago');
const { InMemoryNotificaciones } = require('../../src/services/InMemoryNotificaciones');
const { EstadoPedido } = require('../../src/domain/estados');

describe('HU-13 · Asignación y reasignación de pedido (Pruebas HTTP)', () => {
    function buildApp(clockIso = '2026-12-15T12:00:00.000Z', listaRepartidores = null) {
        const clock = fixedClock(clockIso);
        const pedidos = new PedidoRepositorio([
            {
                id_pedido: 'PED-10',
                id_cliente: 'CLI-01',
                id_restaurante: 'RES-01',
                estado: EstadoPedido.EN_PREPARACION,
                importe_total: 25,
                creado_en: clockIso,
            },
        ]);
        const repartidores = new RepartidorRepositorio(
            listaRepartidores || [
                {
                    id_repartidor: 'REP-01',
                    disponible: true,
                    prioridad: 2,
                    rechazos_consecutivos: 0,
                    valoracion_media: 4.5,
                    distancia_km: 1.2,
                },
            ]
        );
        const repartos = new RepartoRepositorio([]);
        const pasarelaPago = new InMemoryPasarelaPago();
        const notificaciones = new InMemoryNotificaciones();

        const app = createApp({
            pedidos,
            repartidores,
            repartos,
            pasarelaPago,
            notificaciones,
            clock,
        });

        return { app, clock, pedidos, repartidores, repartos, pasarelaPago, notificaciones };
    }

    test('HU-13 CA1 · Asigna el pedido al repartidor disponible seleccionado', async () => {
        const { app } = buildApp();

        const res = await request(app)
            .post('/deliveries/assign')
            .send({ id_pedido: 'PED-10' });

        expect([200, 201]).toContain(res.status);
        expect(res.body.id_repartidor).toBe('REP-01');
    });

    test('HU-13 CA3 · Cancela, reembolsa y responde con motivo cuando no hay repartidores tras 15 min', async () => {
        const { app, clock, pedidos, pasarelaPago } = buildApp('2026-12-15T12:00:00.000Z', []);
        clock.advanceSeconds(15 * 60);

        const res = await request(app)
            .post('/deliveries/assign')
            .send({ id_pedido: 'PED-10' });

        expect([400, 409]).toContain(res.status);
        expect(typeof res.body.reason).toBe('string');
        expect(pedidos.findById('PED-10').estado).toBe(EstadoPedido.CANCELADO);
        expect(pasarelaPago.reembolsos).toHaveLength(1);
    });
});
