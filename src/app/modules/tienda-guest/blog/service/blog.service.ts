import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { URL_SERVICIOS } from '../../../../config/config';

import { map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class BlogService {
  constructor(private http: HttpClient) {}

  // Obtener todos los artículos publicados
  getListArticles() {
    let URL = URL_SERVICIOS + "/ecommerce/blog/articles";
    return this.http.get(URL);
  }

  // Obtener el detalle por SLUG (para URLs amigables)
  getArticleBySlug(slug: string) {
  // Cambiamos 'pages/blog/articulo' por 'ecommerce/blog/article'
    let URL = URL_SERVICIOS + "/ecommerce/blog/article/" + slug;
    return this.http.get(URL);
  }  
}