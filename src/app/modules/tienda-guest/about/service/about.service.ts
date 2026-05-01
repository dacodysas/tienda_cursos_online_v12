import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { URL_SERVICIOS } from '../../../../config/config';
//import { URL_SERVICIOS } from 'src/app/config/config'; // Asegúrate de que esta ruta sea la de tu config

@Injectable({
  providedIn: 'root'
})
export class AboutService {

  constructor(
    private http: HttpClient,
  ) { }

  /**
   * Obtiene la información de "Nosotros" desde el Ecommerce
   */
  getAbout() {
    let URL = URL_SERVICIOS + "/ecommerce/about";
    return this.http.get(URL);
  }
}