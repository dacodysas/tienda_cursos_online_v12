import { Component } from '@angular/core';
import { Router } from '@angular/router'; // Importamos el Router para detectar la URL actual

@Component({
  selector: 'app-tienda-auth',
  templateUrl: './tienda-auth.component.html',
  styleUrl: './tienda-auth.component.scss'
})
export class TiendaAuthComponent {

  /* Constructor del componente:
     Inyectamos el servicio Router como 'public' para que sea accesible 
     directamente desde el archivo HTML (tienda-auth.component.html).
  */
  constructor(public router: Router) {}
}