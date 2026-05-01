import { Component, OnInit } from '@angular/core';
import { BlogService } from '../service/blog.service';

@Component({
  selector: 'app-blog-list',
  templateUrl: './blog-list.component.html',
  styleUrl: './blog-list.component.scss'
})
export class BlogListComponent implements OnInit {
  
  articles: any[] = [];

  constructor(private blogService: BlogService) {}

  ngOnInit(): void {
    this.getArticles();
  }

  getArticles() {
    this.blogService.getListArticles().subscribe((resp: any) => {
      // Los datos vienen en resp.articles.data según el Resource de Laravel
      this.articles = resp.articles.data; 
    });
  }

  /**
   * Genera las clases de estilo para las etiquetas basadas en su ID
   * para mantener la coherencia visual con el detalle del artículo.
   */
  getBadgeDetails(TAG: any) {
    // Definimos la paleta de colores suaves
    const colors = ['primary', 'success', 'info', 'warning', 'danger', 'dark'];
    
    // Usamos el ID del tag para asignar un color de forma rotativa
    const colorClass = colors[TAG.id % colors.length];

    // Retornamos la clase que el CSS se encargará de pintar
    return `badge-light-${colorClass}`;
  }
}