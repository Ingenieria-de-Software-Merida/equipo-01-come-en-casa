
const { Pedido } = require('../../src/domain/Pedido');
const { EstadoPedido } = require('../../src/domain/estados');
const { BusinessRuleError } = require('../../src/domain/BusinessRuleError');
const { fixedClock } = require('../../src/clock');

describe('HU-15 - Confirmar entrega mediante PIN', () => {

    let pedido;
    let clock;

    // Creamos un pedido nuevo antes de cada prueba
    beforeEach(() => {
        clock = fixedClock('2026-12-17T12:00:00.000Z');

        pedido = new Pedido({
            id_pedido: 'PED-15',
            id_cliente: 'CLI-01',
            id_restaurante: 'RES-01',
            id_repartidor: 'REP-01',
            estado: EstadoPedido.EN_REPARTO,
            metodo_pago: 'TARJETA',
            pin_entrega: '4821'
        });
    });

    test('HU-15 CA1 - Confirmar entrega con PIN correcto', () => {
        pedido.confirmarEntrega('4821', clock.now());

        expect(pedido.estado).toBe(EstadoPedido.ENTREGADO);
        expect(pedido.entregado_en).toBe(clock.nowIso());
    });

    test('HU-15 CA1 - Rechazar PIN incorrecto', () => {
        expect(() => {
            pedido.confirmarEntrega('4822', clock.now());
        }).toThrow(BusinessRuleError);

        expect(pedido.estado).toBe(EstadoPedido.EN_REPARTO);
        expect(pedido.entregado_en).toBeNull();
    });

    test('RN-16 - Rechazar PIN de tres cifras', () => {
        expect(() => {
            pedido.confirmarEntrega('482', clock.now());
        }).toThrow(BusinessRuleError);

        expect(pedido.estado).toBe(EstadoPedido.EN_REPARTO);
    });

    test('RN-16 - Rechazar PIN de cinco cifras', () => {
        expect(() => {
            pedido.confirmarEntrega('48210', clock.now());
        }).toThrow(BusinessRuleError);

        expect(pedido.estado).toBe(EstadoPedido.EN_REPARTO);
    });

    test('RN-16 - Rechazar PIN con letras', () => {
        expect(() => {
            pedido.confirmarEntrega('ABCD', clock.now());
        }).toThrow(BusinessRuleError);

        expect(pedido.estado).toBe(EstadoPedido.EN_REPARTO);
    });

    test('RN-16 - Rechazar PIN vacio', () => {
        expect(() => {
            pedido.confirmarEntrega('', clock.now());
        }).toThrow(BusinessRuleError);

        expect(pedido.estado).toBe(EstadoPedido.EN_REPARTO);
    });

    test('RN-16 - Aceptar PIN correcto con cero inicial', () => {
        pedido.pin_entrega = '0123';

        pedido.confirmarEntrega('0123', clock.now());

        expect(pedido.estado).toBe(EstadoPedido.ENTREGADO);
    });

    test('HU-15 - Rechazar un pedido ya entregado', () => {
        pedido.estado = EstadoPedido.ENTREGADO;

        expect(() => {
            pedido.confirmarEntrega('4821', clock.now());
        }).toThrow(BusinessRuleError);

        expect(pedido.estado).toBe(EstadoPedido.ENTREGADO);
    });

    test('HU-15 - Rechazar un pedido cancelado', () => {
        pedido.estado = EstadoPedido.CANCELADO;

        expect(() => {
            pedido.confirmarEntrega('4821', clock.now());
        }).toThrow(BusinessRuleError);

        expect(pedido.estado).toBe(EstadoPedido.CANCELADO);
    });

});
