
const request = require('supertest');
const { createApp } = require('../../src/app');
const { fixedClock } = require('../../src/clock');
const { PedidoRepositorio } = require('../../src/repositories/PedidoRepositorio');
const { RepartoRepositorio } = require('../../src/repositories/RepartoRepositorio');
const { RepartidorRepositorio } = require('../../src/repositories/RepartidorRepositorio');
const { EstadoPedido } = require('../../src/domain/estados');
const { EstadoReparto } = require('../../src/domain/Reparto');

describe('HU-15 - Pruebas HTTP de confirmacion de entrega', () => {

    let app;
    let clock;
    let pedidos;
    let repartos;
    let repartidores;

    // Preparamos la aplicacion antes de cada prueba
    beforeEach(() => {
        clock = fixedClock('2026-12-17T12:00:00.000Z');

        pedidos = new PedidoRepositorio([
            {
                id_pedido: 'PED-15',
                id_cliente: 'CLI-01',
                id_restaurante: 'RES-01',
                id_repartidor: 'REP-01',
                estado: EstadoPedido.EN_REPARTO,
                metodo_pago: 'TARJETA',
                pin_entrega: '4821'
            }
        ]);

        repartos = new RepartoRepositorio([
            {
                id_reparto: 'RPT-15',
                id_pedido: 'PED-15',
                id_repartidor: 'REP-01',
                estado: EstadoReparto.ACEPTADO,
                ofrecido_en: clock.nowIso()
            }
        ]);

        repartidores = new RepartidorRepositorio([
            {
                id_repartidor: 'REP-01',
                nombre: 'Repartidor de prueba',
                disponible: false
            }
        ]);

        app = createApp({
            pedidos,
            repartos,
            repartidores,
            clock
        });
    });

    test('200 - Confirmar entrega con PIN correcto', async () => {
        const res = await request(app)
            .post('/deliveries/RPT-15/confirm')
            .send({
                id_repartidor: 'REP-01',
                pin: '4821'
            });

        expect(res.status).toBe(200);
        expect(res.body.estado_pedido).toBe(EstadoPedido.ENTREGADO);
        expect(res.body.estado_reparto).toBe(EstadoReparto.COMPLETADO);
        expect(res.body.entregado_en).toBe(clock.nowIso());
        expect(res.body.pin_entrega).toBeUndefined();

        expect(pedidos.findById('PED-15').estado)
            .toBe(EstadoPedido.ENTREGADO);

        expect(repartos.findById('RPT-15').estado)
            .toBe(EstadoReparto.COMPLETADO);
    });

    test('400 - Rechazar PIN incorrecto', async () => {
        const res = await request(app)
            .post('/deliveries/RPT-15/confirm')
            .send({
                id_repartidor: 'REP-01',
                pin: '9999'
            });

        expect(res.status).toBe(400);

        expect(pedidos.findById('PED-15').estado)
            .toBe(EstadoPedido.EN_REPARTO);

        expect(repartos.findById('RPT-15').estado)
            .toBe(EstadoReparto.ACEPTADO);
    });

    test('400 - Rechazar PIN de tres cifras', async () => {
        const res = await request(app)
            .post('/deliveries/RPT-15/confirm')
            .send({
                id_repartidor: 'REP-01',
                pin: '482'
            });

        expect(res.status).toBe(400);

        expect(pedidos.findById('PED-15').estado)
            .toBe(EstadoPedido.EN_REPARTO);
    });

    test('400 - Rechazar PIN con letras', async () => {
        const res = await request(app)
            .post('/deliveries/RPT-15/confirm')
            .send({
                id_repartidor: 'REP-01',
                pin: 'ABCD'
            });

        expect(res.status).toBe(400);

        expect(pedidos.findById('PED-15').estado)
            .toBe(EstadoPedido.EN_REPARTO);
    });

    test('400 - Rechazar una peticion sin PIN', async () => {
        const res = await request(app)
            .post('/deliveries/RPT-15/confirm')
            .send({
                id_repartidor: 'REP-01'
            });

        expect(res.status).toBe(400);

        expect(pedidos.findById('PED-15').estado)
            .toBe(EstadoPedido.EN_REPARTO);
    });

    test('404 - Rechazar reparto inexistente', async () => {
        const res = await request(app)
            .post('/deliveries/RPT-99/confirm')
            .send({
                id_repartidor: 'REP-01',
                pin: '4821'
            });

        expect(res.status).toBe(404);
        expect(res.body.reason).toBe('Reparto no encontrado');
    });

    test('409 - Rechazar repartidor incorrecto', async () => {
        const res = await request(app)
            .post('/deliveries/RPT-15/confirm')
            .send({
                id_repartidor: 'REP-02',
                pin: '4821'
            });

        expect(res.status).toBe(409);

        expect(pedidos.findById('PED-15').estado)
            .toBe(EstadoPedido.EN_REPARTO);
    });

    test('409 - No permitir confirmar dos veces la entrega', async () => {
        const primera = await request(app)
            .post('/deliveries/RPT-15/confirm')
            .send({
                id_repartidor: 'REP-01',
                pin: '4821'
            });

        expect(primera.status).toBe(200);

        const segunda = await request(app)
            .post('/deliveries/RPT-15/confirm')
            .send({
                id_repartidor: 'REP-01',
                pin: '4821'
            });

        expect(segunda.status).toBe(409);

        expect(pedidos.findById('PED-15').estado)
            .toBe(EstadoPedido.ENTREGADO);
    });


    // Comprobamos la integracion de la HU-15 con la HU-16
    test('HU-15 CA1 - Permitir valorar el pedido despues de la entrega', async () => {

        const datosValoracion = {
            id_pedido: 'PED-15',
            id_cliente: 'CLI-01',
            puntuacion_restaurante: 4,
            puntuacion_repartidor: 5
        };

        // Antes de entregar el pedido no se puede valorar
        const antes = await request(app)
            .post('/ratings')
            .send(datosValoracion);

        expect(antes.status).toBe(409);

        // Confirmamos la entrega con el PIN correcto
        const entrega = await request(app)
            .post('/deliveries/RPT-15/confirm')
            .send({
                id_repartidor: 'REP-01',
                pin: '4821'
            });

        expect(entrega.status).toBe(200);

        // Comprobamos que el pedido esta entregado
        expect(pedidos.findById('PED-15').estado)
            .toBe(EstadoPedido.ENTREGADO);

        // Despues de la entrega el cliente puede valorar
        const despues = await request(app)
            .post('/ratings')
            .send(datosValoracion);

        expect(despues.status).toBe(201);
        expect(despues.body.id_valoracion).toBeDefined();
        expect(despues.body.puntuacion_restaurante).toBe(4);
        expect(despues.body.puntuacion_repartidor).toBe(5);
    });



});
