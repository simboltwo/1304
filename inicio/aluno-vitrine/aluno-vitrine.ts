import { Component, Input, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { buildIdSlug } from '../../../core/utils/route-slug';
@Component({ selector: 'app-aluno-vitrine', standalone: true, imports: [CommonModule, RouterModule], templateUrl: './aluno-vitrine.html', styleUrls: ['./aluno-vitrine.scss'] })
export class AlunoVitrineComponent implements AfterViewInit {
  @Input() alunos: any[] = [];
  @ViewChild('track') track!: ElementRef<HTMLElement>;
  activeIndex = 0;
  ngAfterViewInit() { this.onScroll(); }
  onScroll() { if (!this.track) return;
    const el = this.track.nativeElement;
    const center = el.scrollLeft + (el.offsetWidth / 2);
    const cards = el.querySelectorAll('.n-3d-card');
    let closestIndex = 0;
    let minDistance = Infinity;
    cards.forEach((card: any, index: number) => {
      const cardCenter = card.offsetLeft + (card.offsetWidth / 2);
      const distance = Math.abs(center - cardCenter);
      if (distance < minDistance) { minDistance = distance; closestIndex = index; } });
    this.activeIndex = closestIndex; }
  scrollLeft() { if (this.activeIndex > 0) { this.scrollToIndex(this.activeIndex - 1); } }
  scrollRight() { if (this.activeIndex < this.alunos.length - 1) { this.scrollToIndex(this.activeIndex + 1); } }
  private scrollToIndex(index: number) { const el = this.track.nativeElement; const cards = el.querySelectorAll('.n-3d-card'); const targetCard = cards[index] as HTMLElement;
    if (targetCard) { const scrollPosition = targetCard.offsetLeft - (el.offsetWidth / 2) + (targetCard.offsetWidth / 2); el.scrollTo({ left: scrollPosition, behavior: 'smooth' }); } }
  getInitials(nome: string | undefined): string { if (!nome) return '?'; const parts = nome.trim().split(' '); if (parts.length === 0) return '?'; if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase(); return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase(); }
  getAlunoSlug(aluno: any): string { return buildIdSlug(aluno.id, aluno.nome); }
}
