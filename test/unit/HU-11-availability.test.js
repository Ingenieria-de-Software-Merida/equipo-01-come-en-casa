const { Repartidor } = require('../../src/domain/Repartidor');
const { RepartidorRepositorio } = require('../../src/repositories/RepartidorRepositorio');

describe('HU-11 · Gestionar disponibilidad de repartidor', () => {
    let repartidor;
    let repositorio;

    beforeEach(() => {
        repartidor = new Repartidor({
            id_repartidor: 'REP-01',
            nombre: 'Repartidor de prueba',
            disponible: true
        });

        repositorio = new RepartidorRepositorio();
        repositorio.save(repartidor);
    });

    test('HU-11 CA1 · permite desconectar al repartidor', () => {
        repartidor.cambiarDisponibilidad(false);

        expect(repartidor.disponible).toBe(false);
    });

    test('HU-11 CA1 · excluye al repartidor desconectado de las ofertas', () => {
        repartidor.cambiarDisponibilidad(false);
        repositorio.save(repartidor);

        expect(repositorio.findDisponibles()).toHaveLength(0);
    });

    test('HU-11 RF-15 · permite volver a conectarse', () => {
        repartidor.cambiarDisponibilidad(false);
        repartidor.cambiarDisponibilidad(true);
        repositorio.save(repartidor);

        expect(repartidor.disponible).toBe(true);
        expect(repositorio.findDisponibles()).toContain(repartidor);
    });

        test.each(['false', 0, 1, null, undefined, {}, []])(
        'Rechaza disponibilidad no booleana: %p',
        (valor) => {
            expect(() => {
                repartidor.cambiarDisponibilidad(valor);
            }).toThrow('La disponibilidad debe ser un booleano');

            expect(repartidor.disponible).toBe(true);
        }
    );

    test('Desconectar un repartidor no afecta a los demás', () => {
        const otro = repositorio.save({
            id_repartidor: 'REP-02',
            nombre: 'Segundo repartidor',
            disponible: true
        });

        repartidor.cambiarDisponibilidad(false);
        repositorio.save(repartidor);

        expect(repositorio.findDisponibles()).toEqual([otro]);
    });

    test('Desconectar dos veces mantiene el estado desconectado', () => {
        repartidor.cambiarDisponibilidad(false);
        repartidor.cambiarDisponibilidad(false);

        expect(repartidor.disponible).toBe(false);
    });
});