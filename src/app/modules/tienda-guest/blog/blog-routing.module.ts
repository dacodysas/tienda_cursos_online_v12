import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BlogComponent } from './blog.component';
import { BlogListComponent } from './blog-list/blog-list.component';
import { BlogDetailComponent } from './blog-detail/blog-detail.component';

const routes: Routes = [
  {
    path: '',
    component: BlogComponent, // Este componente debe tener un <router-outlet></router-outlet>
    children: [
      {
        path: '', // Esto cargará en: dominio.com/blog
        component: BlogListComponent,
      },
      {
        path: 'articulo/:slug', // Esto cargará en: dominio.com/blog/articulo/mi-post
        component: BlogDetailComponent,
      }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BlogRoutingModule { }
