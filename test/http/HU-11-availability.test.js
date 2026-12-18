const request = require('supertest');
const { createApp } = require('../../src/app');
const { RepartidorRepositorio } = require('../../src/repositories/RepartidorRepositorio');
const { fixedClock } = require('../../src/clock');
const { PedidoRepositorio } = require('../../src/repositories/PedidoRepositorio');
const { RepartoRepositorio } = require('../../src/repositories/RepartoRepositorio');
const { EstadoPedido } = require('../../src/domain/estados');

describe('HU-11 · Disponibilidad del repartidor HTTP', () => {
    let app;
    let repartidores;

    beforeEach(() => {
        repartidores = new RepartidorRepositorio();

        repartidores.save({
            id_repartidor: 'REP-01',
            nombre: 'Repartidor de prueba',
            disponible: true
        });

        app = createApp({ repartidores });
    });

    test('CA1 · desconectar repartidor devuelve 200', async () => {
        const response = await request(app)
            .patch('/drivers/REP-01/availability')
            .send({ disponible: false });

        expect(response.status).toBe(200);
        expect(response.body.disponible).toBe(false);
        expect(repartidores.findDisponibles()).toHaveLength(0);
    });

    test('RF-15 · permite volver a conectarse', async () => {
        repartidores.findById('REP-01').disponible = false;

        const response = await request(app)
            .patch('/drivers/REP-01/availability')
            .send({ disponible: true });

        expect(response.status).toBe(200);
        expect(response.body.disponible).toBe(true);
        expect(repartidores.findDisponibles()).toHaveLength(1);
    });

    test('Repartidor inexistente devuelve 404', async () => {
        const response = await request(app)
            .patch('/drivers/INEXISTENTE/availability')
            .send({ disponible: false });

        expect(response.status).toBe(404);
        expect(response.body.reason).toBe('Repartidor no encontrado');
    });

    test.each(['false', 1, null, undefined])(
        'Disponibilidad incorrecta (%s) devuelve 400',
        async (valor) => {
            const response = await request(app)
                .patch('/drivers/REP-01/availability')
                .send({ disponible: valor });

            expect(response.status).toBe(400);
            expect(repartidores.findById('REP-01').disponible).toBe(true);
        }
    );
        test('HU-11 CA1 · Un repartidor desconectado no recibe nuevas ofertas', async () => {
        const clockIso = '2026-12-15T12:00:00.000Z';
        const clock = fixedClock(clockIso);

        const pedidos = new PedidoRepositorio([
            {
                id_pedido: 'PED-10',
                id_cliente: 'CLI-01',
                id_restaurante: 'RES-01',
                estado: EstadoPedido.EN_PREPARACION,
                importe_total: 25,
                creado_en: clockIso
            }
        ]);

        const repartidores = new RepartidorRepositorio([
            {
                id_repartidor: 'REP-01',
                nombre: 'Repartidor cercano',
                disponible: true,
                prioridad: 2,
                distancia_km: 1
            },
            {
                id_repartidor: 'REP-02',
                nombre: 'Segundo repartidor',
                disponible: true,
                prioridad: 2,
                distancia_km: 5
            }
        ]);

        const repartos = new RepartoRepositorio([]);

        const app = createApp({
            pedidos,
            repartidores,
            repartos,
            clock
        });

        const desconexion = await request(app)
            .patch('/drivers/REP-01/availability')
            .send({ disponible: false });

        expect(desconexion.status).toBe(200);
        expect(desconexion.body.disponible).toBe(false);

        const asignacion = await request(app)
            .post('/deliveries/assign')
            .send({ id_pedido: 'PED-10' });

        expect(asignacion.status).toBe(200);
        expect(asignacion.body.id_repartidor).toBe('REP-02');
    });
});