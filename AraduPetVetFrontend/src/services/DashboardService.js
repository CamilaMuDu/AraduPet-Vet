import axios from 'axios';

const BASE_URL = import.meta.env.VITE_BASE_URL + 'dashboard';

class DashboardService {

  obtenerResumenHoy() {
    return axios.get(BASE_URL, this.opcionesAutenticacion());
  }

  obtenerResumen(fecha) {
    return axios.get(
      BASE_URL + '/resumen/' + fecha,
      this.opcionesAutenticacion()
    );
  }

  opcionesAutenticacion() {
    const token = sessionStorage.getItem('token');

    return {
      headers: {
        Authorization: 'Bearer ' + (token || '')
      }
    };
  }
}

export default new DashboardService();