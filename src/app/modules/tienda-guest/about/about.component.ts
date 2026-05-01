import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { AboutService } from './service/about.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser'; // Importar esto

@Component({
  selector: 'app-about',
  templateUrl: './about.component.html',
  styleUrls: ['./about.component.scss']
})
export class AboutComponent implements OnInit {
  ABOUT: any = null;
  isVideoClicked: boolean = false; // Control de vista
  safeVideoUrl: SafeResourceUrl | null = null;

  constructor(
    private aboutService: AboutService,
    private cdRef: ChangeDetectorRef,
    private sanitizer: DomSanitizer // Inyectar el sanitizer
  ) { }

  ngOnInit(): void {
    this.aboutService.getAbout().subscribe({
      next: (res: any) => {
        this.ABOUT = res.about;
        if (this.ABOUT.vimeo_id) {
          // Construimos la URL de reproducción automática
          const url = `https://player.vimeo.com/video/${this.ABOUT.vimeo_id}?autoplay=1&title=0&byline=0&portrait=0`;
          this.safeVideoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
        }
        this.cdRef.detectChanges();
      }
    });
  }

  

  playVideo(event: Event) {
    event.preventDefault();
    this.isVideoClicked = true;
  }
}