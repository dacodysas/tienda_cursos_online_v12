import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BlogService } from '../service/blog.service';

@Component({
  selector: 'app-blog-detail',
  templateUrl: './blog-detail.component.html',
  styleUrl: './blog-detail.component.scss'
})
export class BlogDetailComponent implements OnInit {

  slug: string = '';
  article: any = null;

  constructor(
    private activatedRoute: ActivatedRoute,
    private blogService: BlogService
  ) { }

  ngOnInit(): void {
    // Escuchamos el slug de la URL
    this.activatedRoute.params.subscribe(params => {
      this.slug = params['slug'];
      this.getArticle();
    });
  }
getBadgeDetails(TAG: any) {
    const colors = ['primary', 'success', 'info', 'warning', 'danger', 'dark'];
    // Usa el ID para elegir un color del array de forma circular
    const colorClass = colors[TAG.id % colors.length];
    
    return `badge-light-${colorClass}`;
}

  getArticle() {
    this.blogService.getArticleBySlug(this.slug).subscribe((resp: any) => {
      this.article = resp.article;
    });
  }

  toggleLike() {
    // Lógica temporal para probar el diseño
    if (!this.article.is_liked) {
        this.article.likes_count++;
        this.article.is_liked = true;
    } else {
        this.article.likes_count--;
        this.article.is_liked = false;
    }
  }
}