
const { fixedClock } = require('../../src/clock');
const { PedidoRepositorio } = require('../../src/repositories/PedidoRepositorio');
const { RepartoRepositorio } = require('../../src/repositories/RepartoRepositorio');
const { RepartidorRepositorio } = require('../../src/repositories/RepartidorRepositorio');
const { RepartoServicio } = require('../../src/services/RepartoServicio');
const { EstadoPedido } = require('../../src/domain/estados');
const { EstadoReparto } = require('../../src/domain/Reparto');
const { BusinessRuleError } = require('../../src/domain/BusinessRuleError');

describe('HU-15 - Servicio de confirmacion de entrega', () => {

    let clock;
    let pedidos;
    let repartos;
    let repartidores;
    let servicio;

    // Preparamos los datos antes de cada prueba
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

        servicio = new RepartoServicio({
            pedidos,
            repartos,
            repartidores,
            clock
        });
    });

    test('HU-15 CA1 - Confirmar pedido y completar reparto', () => {
        servicio.confirmarEntrega('RPT-15', {
            id_repartidor: 'REP-01',
            pin: '4821'
        });

        const pedido = pedidos.findById('PED-15');
        const reparto = repartos.findById('RPT-15');

        expect(pedido.estado).toBe(EstadoPedido.ENTREGADO);
        expect(pedido.entregado_en).toBe(clock.nowIso());
        expect(reparto.estado).toBe(EstadoReparto.COMPLETADO);
    });

    test('HU-15 CA1 - PIN incorrecto no modifica los estados', () => {
        expect(() => {
            servicio.confirmarEntrega('RPT-15', {
                id_repartidor: 'REP-01',
                pin: '9999'
            });
        }).toThrow(BusinessRuleError);

        expect(pedidos.findById('PED-15').estado)
            .toBe(EstadoPedido.EN_REPARTO);

        expect(repartos.findById('RPT-15').estado)
            .toBe(EstadoReparto.ACEPTADO);
    });

    test('HU-15 - Rechazar un repartidor incorrecto', () => {
        expect(() => {
            servicio.confirmarEntrega('RPT-15', {
                id_repartidor: 'REP-02',
                pin: '4821'
            });
        }).toThrow(BusinessRuleError);

        expect(pedidos.findById('PED-15').estado)
            .toBe(EstadoPedido.EN_REPARTO);

        expect(repartos.findById('RPT-15').estado)
            .toBe(EstadoReparto.ACEPTADO);
    });

    test('HU-15 - Rechazar un pedido inexistente', () => {
        pedidos.delete('PED-15');

        expect(() => {
            servicio.confirmarEntrega('RPT-15', {
                id_repartidor: 'REP-01',
                pin: '4821'
            });
        }).toThrow(BusinessRuleError);

        expect(repartos.findById('RPT-15').estado)
            .toBe(EstadoReparto.ACEPTADO);
    });

    test('HU-15 - Rechazar un reparto inexistente', () => {
        expect(() => {
            servicio.confirmarEntrega('RPT-99', {
                id_repartidor: 'REP-01',
                pin: '4821'
            });
        }).toThrow(BusinessRuleError);

        expect(pedidos.findById('PED-15').estado)
            .toBe(EstadoPedido.EN_REPARTO);
    });

    test('HU-15 - Rechazar un reparto no aceptado', () => {
        const reparto = repartos.findById('RPT-15');
        reparto.estado = EstadoReparto.OFERTADO;
        repartos.save(reparto);

        expect(() => {
            servicio.confirmarEntrega('RPT-15', {
                id_repartidor: 'REP-01',
                pin: '4821'
            });
        }).toThrow(BusinessRuleError);

        expect(pedidos.findById('PED-15').estado)
            .toBe(EstadoPedido.EN_REPARTO);
    });

    test('HU-15 - No permitir confirmar dos veces la entrega', () => {
        servicio.confirmarEntrega('RPT-15', {
            id_repartidor: 'REP-01',
            pin: '4821'
        });

        expect(() => {
            servicio.confirmarEntrega('RPT-15', {
                id_repartidor: 'REP-01',
                pin: '4821'
            });
        }).toThrow(BusinessRuleError);

        expect(pedidos.findById('PED-15').estado)
            .toBe(EstadoPedido.ENTREGADO);

        expect(repartos.findById('RPT-15').estado)
            .toBe(EstadoReparto.COMPLETADO);
    });

});
