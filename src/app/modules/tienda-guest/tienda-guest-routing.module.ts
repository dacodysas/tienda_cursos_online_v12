import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TiendaGuestComponent } from './tienda-guest.component';
import { CoursesDetailComponent } from './courses-detail/courses-detail.component';
import { AboutComponent } from './about/about.component';
import { FilterCoursesComponent } from './filter-courses/filter-courses.component';

const routes: Routes = [
  {
    path: '',
    component: TiendaGuestComponent,
    children: [
      {
        path: 'landing-curso/:slug',
        component: CoursesDetailComponent
      },
      {
        path: 'cursos',
        component: FilterCoursesComponent,
      },
      {
        path: 'nosotros', // CAMBIO AQUÍ: Ahora es Lazy Loading
        loadChildren: () => import('./about/about.module').then(m => m.AboutModule)
      },
      {
        path: 'blog',
        loadChildren: () => import('./blog/blog.module').then(m => m.BlogModule)
      }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class TiendaGuestRoutingModule { }
