import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core'; 
import { TiendaAuthService } from '../service/tienda-auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer } from '@angular/platform-browser';
import Player from '@vimeo/player';
import { URL_BACKEND } from '../../../config/config';
import { ToastrService } from 'ngx-toastr';

declare function alertDanger([]: any): any;
declare function alertSuccess([]: any): any;

@Component({
  selector: 'app-course-leason',
  templateUrl: './course-leason.component.html',
  styleUrls: ['./course-leason.component.css']
})
export class CourseLeasonComponent implements OnInit, OnDestroy {

  public user: any;
  safe_url_video: any = null;
  private last_video_id: number | null = null;
  private cached_safe_url: any = null;
  private vimeo_player: Player | null = null;
  slug: any = null;
  courses_selected: any = null;
  clase_selected: any = null;
  clases_checkeds_array: string[] = []; 
  porcentaje_progreso: number = 0;   
  selected_section_index: number = 0;
  public quiz_active: boolean = false;
  public question_selected: any = null;
  public question_index: number = 0;
  public selected_option: any = null;
  public displayTime: string = '00:00:00';
  private timer: any;
  private timeRemaining: number = 0;
  public quiz_concluido: boolean = false;
  public quiz_intentos_superados: boolean = false;
  public cargandoSiguiente: boolean = false;

  constructor(
    public tiendaAuthService: TiendaAuthService,
    public activedRoute: ActivatedRoute,
    public router: Router,
    public Sanitizer: DomSanitizer,
    public cdr: ChangeDetectorRef,
    public toaster: ToastrService,
  ) { }

  ngOnInit(): void {
    this.user = this.tiendaAuthService.authService.user; 
    this.activedRoute.params.subscribe((resp: any) => {
      this.slug = resp.slug;
      if (this.slug) {
        this.initCourseData();
      }
    });
  }
  ngOnDestroy(): void {
    if (this.vimeo_player) {
      this.vimeo_player.unload();
    }
    this.stopTimer();
  } 
  isClaseBloqueada(clase: any, section: any, index: number): boolean {
    if (!this.courses_selected || !this.courses_selected.malla) return false;

    if (this.courses_selected.malla[0].id === section.id && index === 0) {
      return false;
    }

    if (index > 0) {
      const claseAnterior = section.clases[index - 1];
      return !this.isClaseVista(claseAnterior.id);
    }

    const sectionIndex = this.courses_selected.malla.findIndex((s: any) => s.id === section.id);
    if (sectionIndex > 0) {
      const seccionAnterior = this.courses_selected.malla[sectionIndex - 1];
      const ultimaClaseSeccionAnterior = seccionAnterior.clases[seccionAnterior.clases.length - 1];
      return !this.isClaseVista(ultimaClaseSeccionAnterior.id);
    }
    return false;
  }
  initCourseData() {
    this.tiendaAuthService.courseLeason(this.slug).subscribe((resp: any) => {
      if (resp.message === 403) {
        alertDanger(resp.message_text);
        this.router.navigateByUrl("/");
        return; 
      }
      if (resp.course) {
        this.courses_selected = resp.course;
        
        // 1. Mantenemos tu lógica de mapeo de malla
        if (resp.sections) {
            this.courses_selected.malla = resp.sections.map((section: any) => {
                return {
                    ...section,
                    clases: section.clases_data 
                };
            });
        }
      
        const progresoDB = resp.clases_checkeds || resp.course?.clases_checkeds;
        if (progresoDB) {
          this.clases_checkeds_array = Array.isArray(progresoDB) 
            ? progresoDB.map((id: any) => id.toString()) 
            : progresoDB.toString().split(',');
        }     
        const lastClaseId = localStorage.getItem("last_clase_id_" + this.courses_selected.id);
        let claseParaAbrir = null;
        if (lastClaseId && this.courses_selected.malla) {
            for (const [index, seccion] of this.courses_selected.malla.entries()) {
                const found = seccion.clases.find((c: any) => c.id == lastClaseId);
                if (found) {
                    claseParaAbrir = found;
                    this.selected_section_index = index; 
                    break;
                }
            }
        }
        if (!claseParaAbrir && this.courses_selected.malla?.length > 0) {
            if (this.courses_selected.malla[0].clases?.length > 0) {
                claseParaAbrir = this.courses_selected.malla[0].clases[0];
                this.selected_section_index = 0;
            }
        }      
        if (claseParaAbrir) {    
          this.quiz_concluido = this.clases_checkeds_array.includes(claseParaAbrir.id.toString());   
          this.quiz_intentos_superados = (
              claseParaAbrir.type == 2 && 
              !this.quiz_concluido && 
              (claseParaAbrir.is_reprobado || claseParaAbrir.intentos_restantes <= 0)
          );

          this.openClase(claseParaAbrir);
          }
      }      
      this.calcularPorcentaje();
      this.cdr.detectChanges(); 
    });
  }
  cargarDetalleCurso() {
    this.tiendaAuthService.showCourse(this.slug).subscribe((resp: any) => {
      if (resp.course && !this.courses_selected) {
        this.courses_selected = resp.course;
      }
    });
  }
  refreshSelectedClase(claseId: number) {
    if(!this.courses_selected || !this.courses_selected.malla) return;
    for (const [index, seccion] of this.courses_selected.malla.entries()) {
      const found = seccion.clases.find((c: any) => c.id === claseId);
      if (found) {
        this.selected_section_index = index; 
        this.openClase(found);
        break;
      }
    }
  }
  urlVideo(clase_selected: any) {
    if (!clase_selected || !clase_selected.vimeo) return '';
    if (this.last_video_id === clase_selected.id && this.cached_safe_url) {
      return this.cached_safe_url;
    }    
    this.last_video_id = clase_selected.id;
    let vimeoId = clase_selected.vimeo.split('/').pop(); 
    let urlConParametros = `https://player.vimeo.com/video/${vimeoId}?api=1&player_id=vimeo-player`;    
    this.cached_safe_url = this.Sanitizer.bypassSecurityTrustResourceUrl(urlConParametros);
    return this.cached_safe_url;
  }
async openClase(clase: any) {
    if (this.clase_selected && this.clase_selected.id === clase.id) return;
    // 🚀 LÓGICA PARA ABRIR EL ACORDEÓN AUTOMÁTICAMENTE
    if (this.courses_selected && this.courses_selected.malla) {
        // Buscamos el índice de la sección que contiene la clase seleccionada
        const sectionIndex = this.courses_selected.malla.findIndex((section: any) => 
            section.clases.some((c: any) => c.id === clase.id)
        );

        if (sectionIndex !== -1) {
            this.selected_section_index = sectionIndex; // Actualiza el índice del acordeón
        }
    }

    // 1. Limpieza absoluta del estado previo
    this.stopTimer();
    if (this.vimeo_player) {
        try {
            await this.vimeo_player.destroy();
            this.vimeo_player = null;
        } catch (e) {
            this.vimeo_player = null;
        }
    }

    // Reset de variables de navegación del Quiz
    this.question_index = 0;
    this.selected_option = null;

    this.clase_selected = clase;
    this.quiz_active = (clase.type == 2 || !clase.vimeo);
    this.quiz_concluido = this.isClaseVista(clase.id);

    this.quiz_intentos_superados = (
        clase.type == 2 && 
        !this.quiz_concluido && 
        clase.is_reprobado === true
    );

    if (this.quiz_active) {
        this.safe_url_video = null; 
        
        // 🚀 EL FIX: Usamos un pequeño delay para que el DOM del Quiz se renderice limpio
        setTimeout(() => {
            if (clase.quiz_questions && clase.quiz_questions.length > 0) {
                this.question_index = 0;
                this.question_selected = this.clase_selected.quiz_questions[this.question_index];
                
                if (!this.quiz_concluido && !this.quiz_intentos_superados) {
                    this.startTimer();
                }
                
                // Forzamos a Angular a reconocer que el botón 'Siguiente' ya tiene datos
                this.cdr.detectChanges();
            }
        }, 300); 

    } else {
        // Lógica de video (se mantiene igual)
        this.urlVideo(clase);
        this.cargandoSiguiente = true; 
        this.cdr.detectChanges();

        setTimeout(() => {
            this.cargandoSiguiente = false;
            this.cdr.detectChanges();
            setTimeout(() => {
                this.initVimeoSmartFeatures();
            }, 300); 
        }, 1200); 
    }

    // Persistencia
    if(this.courses_selected) {
        localStorage.setItem("last_clase_id_" + this.courses_selected.id, clase.id);
    }
    this.cdr.detectChanges();
}
  navegarPregunta(incremento: number) {
    const nuevoIndice = this.question_index + incremento;
    if (nuevoIndice < 0 || nuevoIndice >= this.clase_selected.quiz_questions.length) return;

    this.question_index = nuevoIndice;
    this.question_selected = this.clase_selected.quiz_questions[this.question_index];
    this.cdr.detectChanges();
  }

startTimer() {
    this.stopTimer();

    // 1. Intentar recuperar tiempo guardado (Persistencia)
    const savedTime = localStorage.getItem(`timer_clase_${this.clase_selected.id}`);
    
    if (savedTime) {
        this.timeRemaining = parseInt(savedTime);
    } else {
        // 2. Si no hay guardado, calcular el tiempo inicial
        let minutes = 30;
        if (this.clase_selected?.quiz?.time_limit) {
            minutes = parseInt(this.clase_selected.quiz.time_limit);
        } else if (this.clase_selected?.time_limit) {
            minutes = parseInt(this.clase_selected.time_limit);
        }
        this.timeRemaining = minutes * 60;
    }

    // Ejecución inmediata del formato para evitar el salto de 0 a 30
    this.formatTime();

    this.timer = setInterval(() => {
        if (this.timeRemaining > 0) {
            this.timeRemaining--;
            this.formatTime();
            
            // Guardar progreso cada segundo para que al refrescar siga igual
            localStorage.setItem(`timer_clase_${this.clase_selected.id}`, this.timeRemaining.toString());
        } else {
            this.stopTimer();
            this.enviarQuiz(); // Opcional: enviar automáticamente al acabar el tiempo
        }
        this.cdr.detectChanges(); 
    }, 1000);
}
  formatTime() {
    const hours = Math.floor(this.timeRemaining / 3600);
    const minutes = Math.floor((this.timeRemaining % 3600) / 60);
    const seconds = this.timeRemaining % 60;
    this.displayTime = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }

  stopTimer() {
    if (this.timer) clearInterval(this.timer);
  }

  seleccionarOpcion(respuesta: string) {
    if (this.quiz_concluido || this.quiz_intentos_superados) return;
    this.question_selected.selected_answer = respuesta;  
    this.cdr.detectChanges();
  }

 enviarQuiz() {
    if (!this.courses_selected) return;

    let data = {
        course_id: this.courses_selected.id,
        clase_id: this.clase_selected.id,
        quiz_id: this.clase_selected.quiz_id,
        answers: this.clase_selected.quiz_questions.map((q: any) => {
            return {
                quiz_question_id: q.id,
                answer_text: q.selected_answer || '' 
            };
        })
    };

    this.tiendaAuthService.storeQuizResults(data).subscribe({
        next: (resp: any) => {
            if (resp.message == 200) {
                const aprobado = resp.resultado.approved;
                const score = resp.resultado.score;
                const idString = this.clase_selected.id.toString(); 
                
                this.clase_selected.last_score = score;
                this.clase_selected.intentos_restantes = resp.intentos_restantes;
                this.clase_selected.is_reprobado = (aprobado == 0 && resp.intentos_restantes <= 0);
                localStorage.removeItem(`timer_clase_${this.clase_selected.id}`);

                if (aprobado) {
                    // 🚀 ACTUALIZACIÓN VISUAL INMEDIATA
                    this.quiz_concluido = true;
                    this.quiz_intentos_superados = false;
                    this.stopTimer();
                    this.actualizarEstadoVisualClase(this.clase_selected.id);

                    // 1. Agregamos el ID al array (si no está)
                    if (!this.clases_checkeds_array.includes(idString)) {
                        this.clases_checkeds_array.push(idString);
                    }
                    
                    // 2. Sincronizamos los datos del curso
                    this.courses_selected.clases_checkeds = this.clases_checkeds_array.join(',');
                    this.courses_selected.state = resp.state; 

                    // 3. 🎯 LA PIEZA FALTANTE: Llamamos al cálculo que usan los videos
                    this.calcularPorcentaje();

                    // 4. Forzamos a Angular a re-pintar antes del alert
                    this.cdr.detectChanges(); 
                    // 🎊 EFECTO DE CONFETI PROFESIONAL
                    this.lanzarConfetiPremium();

                    // 5. Retrasamos el alert para que se vea el 100% al fondo
                    setTimeout(() => {
                        this.toaster.success(`¡FELICITACIONES! Puntaje: ${score}%`);
                    }, 150);

                } else {
                    this.toaster.warning(`Examen no aprobado.\nPuntaje: ${score}%\nIntentos restantes: ${resp.intentos_restantes}`);
                    
                    if (this.clase_selected.is_reprobado || resp.intentos_restantes <= 0) {
                        this.quiz_intentos_superados = true;
                        this.quiz_concluido = false; 
                        this.stopTimer();
                    }

                    this.clases_checkeds_array = this.clases_checkeds_array.filter(id => id !== idString);
                    // Recalculamos por si acaso para mantener la coherencia
                    this.calcularPorcentaje();
                }

                this.cdr.detectChanges(); 
                
            } else {
                alert(resp.text);
            }
        },
        error: (err: any) => {
            this.cdr.detectChanges();
        }
    });
}
  actualizarEstadoVisualClase(claseId: any) {
    // 1. Marcamos visualmente en el objeto de la malla (si es necesario)
    if (this.courses_selected && this.courses_selected.sections) {
        this.courses_selected.sections.forEach((section: any) => {
            section.clases.forEach((clase: any) => {
                if (clase.id === claseId) {
                    clase.is_check = true; 
                }
            });
        });
    }

    const idString = claseId.toString();
    
    if (!this.clases_checkeds_array.includes(idString)) {
        this.clases_checkeds_array.push(idString);
        
        // Disparamos la detección de cambios para que el HTML reaccione
        this.cdr.detectChanges();
    }
  }

  initVimeoSmartFeatures() {
      const iframe = document.getElementById('vimeo-player') as HTMLIFrameElement;
      if (!iframe) return;
      
      // Nos aseguramos de que no haya una instancia previa
      if(this.vimeo_player) { this.vimeo_player = null; }

      this.vimeo_player = new Player(iframe);

      this.vimeo_player.ready().then(() => {
          // Recuperar el último segundo visto para retomar el video
          const tiempoGuardado = this.clase_selected?.vimeo_last_time_second || 
                                this.clase_selected?.last_time_second || 0;
          if (tiempoGuardado > 0) {
              this.vimeo_player?.setCurrentTime(Number(tiempoGuardado)).catch(() => {});
          }
      });

      // EVENTO CLAVE: Cuando el video termina
      this.vimeo_player.on('ended', () => {
          // Guardar progreso definitivo en la base de datos
          this.marcarComoVisto(this.clase_selected.id);

          const siguiente = this.findNextClase(this.clase_selected.id);
          if (siguiente) {
              // Reiniciamos el ciclo llamando a openClase
              this.openClase(siguiente); 
              window.scrollTo({ top: 0, behavior: 'smooth' });
          }
      });

      // EVENTO DE SEGUIMIENTO: Cada 5 segundos guarda progreso parcial
      this.vimeo_player.on('timeupdate', (data) => {
          const segundos = Math.floor(data.seconds);
          
          // Si llega al 90%, lo marcamos como visto preventivamente
          if (data.percent >= 0.97) {
              if (!this.isClaseVista(this.clase_selected.id)) {
                  this.marcarComoVisto(this.clase_selected.id);
              }
          }

          // Guardado recurrente cada 5 segundos en la base de datos
          if (segundos > 0 && segundos % 4 === 0) {
              this.saveVideoProgress(data.seconds); 
          }
      });
  }

  saveVideoProgress(segundos: number) {
    const data = {
        course_id: this.courses_selected.id,
        course_clase_id: this.clase_selected.id,
        last_time_second: segundos
    };
    this.tiendaAuthService.saveVideoProgress(data).subscribe();
  }

  marcarComoVisto(claseId: number) {
    if (!this.courses_selected) return;
    
    const idStr = claseId.toString();
    if (this.clases_checkeds_array.includes(idStr)) return;

    this.clases_checkeds_array = [...this.clases_checkeds_array, idStr];
    this.calcularPorcentaje();
    
    this.cdr.detectChanges(); 

    let data = {
        course_id: this.courses_selected.id,
        lesson_id: claseId 
    };

    this.tiendaAuthService.updateLessonState(data).subscribe({
        next: (resp: any) => {
            // SINCRONIZACIÓN EN TIEMPO REAL:
            // Si el backend responde con state: 2, lo asignamos al curso actual
            if (resp && resp.state !== undefined) {
                this.courses_selected.state = resp.state;
            }
            this.cdr.detectChanges(); 
        },
        error: (err) => {
            this.clases_checkeds_array = this.clases_checkeds_array.filter(id => id !== idStr);
            this.calcularPorcentaje();
            this.cdr.detectChanges();
        }
    });
}

  isClaseVista(claseId: any): boolean {
    if (!this.clases_checkeds_array || this.clases_checkeds_array.length === 0) return false;
    return this.clases_checkeds_array.includes(claseId.toString());
  }

  calcularPorcentaje() {
    if (!this.courses_selected || !this.courses_selected.malla) return;
    let total = 0;
    this.courses_selected.malla.forEach((m: any) => {
        if(m.clases) total += m.clases.length;
    });
    if (total > 0) {
      this.porcentaje_progreso = Math.round((this.clases_checkeds_array.length / total) * 100);
    }
  }

  getFileUrl(file: any): string {
    if (!file) return '#';
    const baseUrl = URL_BACKEND; 
    const fileName = file.name_file || (file.url ? file.url.split('/').pop() : null);
    if (!fileName) return '#';
    return baseUrl + 'storage/clases_files/' + fileName;
  }

  downloadForzado(file: any) {
    const urlFinal = this.getFileUrl(file);
    if (urlFinal !== '#') {
        window.open(urlFinal, '_blank');
    }
  }   
  getTotalesSeccion(seccion: any): string {
    let totalMinutos = 0;

    if (seccion.clases && seccion.clases.length > 0) {
        seccion.clases.forEach((clase: any) => {
            // Usamos 'time_clase' que es lo que muestra tu consola
            if (clase.time_clase) {
                // Extrae todos los números del string (ej: "0 hrs 3 mins" -> [0, 3])
                const numeros = clase.time_clase.match(/\d+/g);
                
                if (numeros) {
                    const valores = numeros.map(Number);
                    if (valores.length === 2) { 
                        // [0] son horas, [1] son minutos
                        totalMinutos += (valores[0] * 60) + valores[1];
                    } else if (valores.length === 1) { 
                        // Si solo viene un número, asumimos minutos
                        totalMinutos += valores[0];
                    }
                }
            }
        });
    }
    
    if (totalMinutos >= 60) {
        const h = Math.floor(totalMinutos / 60);
        const m = totalMinutos % 60;
        return m > 0 ? `${h} h ${m} min` : `${h} h`;
    }
    
    return totalMinutos > 0 ? `${totalMinutos} min` : '0 min';
  }
  findNextClase(currentClaseId: number): any {
    if (!this.courses_selected || !this.courses_selected.malla) return null;

    let allClases: any[] = [];
    // Aplanamos todas las clases de todas las secciones en una sola lista
    this.courses_selected.malla.forEach((seccion: any) => {
        if (seccion.clases) {
        allClases = [...allClases, ...seccion.clases];
        }
    });

    const currentIndex = allClases.findIndex(c => c.id === currentClaseId);
    
    // Si encontramos la clase y no es la última, retornamos la siguiente
    if (currentIndex !== -1 && currentIndex < allClases.length - 1) {
        return allClases[currentIndex + 1];
    }

    return null; // No hay más clases o es la última
  }
  lanzarConfetiPremium() {
    const confetti = (window as any).confetti;
    if (!confetti) return;

    const duracion = 3 * 1000; // 3 segundos de ráfagas
    const end = Date.now() + duracion;

    const frame = () => {
        // Disparo desde la IZQUIERDA hacia el centro (ángulo 60°)
        confetti({
            particleCount: 4,
            angle: 60,
            spread: 45,
            startVelocity: 90,   // 🔥 MÁS VELOCIDAD (original ~45-50)
            origin: { x: 0, y: 0.8 }, // Un poco más arriba del borde inferior
            colors: ['#26ccff', '#a25afd', '#ff5e7e']
        });

        // Disparo desde la DERECHA hacia el centro (ángulo 120°)
        confetti({
            particleCount: 4,
            angle: 120,
            spread: 45,
            startVelocity: 90,   // 🔥 MÁS VELOCIDAD
            origin: { x: 1, y: 0.8 },
            colors: ['#88ff5a', '#fcff42', '#ffa62d']
        });

        if (Date.now() < end) {
            requestAnimationFrame(frame);
        }
    };
    
    frame();
}
}