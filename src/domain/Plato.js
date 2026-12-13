/**
 * Entidad Plato: representa un plato ofertado por un restaurante.
 */
class Plato
{
    /**
     * @param {object} params
     * @param {string} params.id_plato
     * @param {string} params.id_restaurante
     * @param {string} params.nombre
     * @param {number} params.precio
     * @param {number} [params.tiempo_preparacion_min=15]
     * @param {boolean} [params.disponible=true]
     */
    constructor(
    {
        id_plato,
        id_restaurante,
        nombre,
        precio,
        tiempo_prep_min = 15,
        disponible = true,
        alergenos = [],
    })
    {
        this.id_plato = id_plato;
        this.id_restaurante = id_restaurante;
        this.nombre = nombre;
        this.precio = Number(precio);
        this.tiempo_prep_min = tiempo_prep_min;
        this.disponible = Boolean(disponible);
        this.alergenos = [...alergenos];
    }
}

module.exports = {
    Plato
};