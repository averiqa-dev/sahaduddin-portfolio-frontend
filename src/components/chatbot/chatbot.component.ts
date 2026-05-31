import { Component, ChangeDetectionStrategy, signal, inject, ElementRef, ViewChild, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

@Component({
  selector: 'app-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chatbot.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatbotComponent implements AfterViewChecked {
  private apiService = inject(ApiService);
  
  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

  isOpen = signal(false);
  userInput = signal('');
  isTyping = signal(false);
  
  messages = signal<ChatMessage[]>([
    {
      role: 'model',
      text: "Hi there! I'm **Saha-Bot**, Sahaduddin's AI assistant. 🤖\n\nI can tell you about Sahaduddin's projects, experience, skills, or even help you get in touch with him. What would you like to know?"
    }
  ]);

  quickActions = [
    { label: '💼 View Projects', text: 'What projects have you built?' },
    { label: '⚡ Core Skills', text: 'What are your core technical skills?' },
    { label: '📞 How to Contact', text: 'How can I contact or hire you?' },
    { label: '👨‍💻 Experience', text: 'Tell me about your professional work experience.' }
  ];

  private shouldScroll = false;

  ngAfterViewChecked(): void {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  toggleChat(): void {
    this.isOpen.update(open => !open);
    if (this.isOpen()) {
      this.shouldScroll = true;
    }
  }

  async sendMessage(customText?: string): Promise<void> {
    const textToSend = (customText || this.userInput()).trim();
    if (!textToSend || this.isTyping()) return;

    // Clear input field if sending user typed text
    if (!customText) {
      this.userInput.set('');
    }

    // 1. Add user message to conversation list
    this.messages.update(prev => [...prev, { role: 'user', text: textToSend }]);
    this.shouldScroll = true;
    this.isTyping.set(true);

    // 2. Format history for backend (mapping it to the required Gemini format)
    const history = this.messages().slice(0, -1).map(msg => ({
      role: msg.role,
      parts: msg.text
    }));

    try {
      // 3. Post to Express Chatbot API
      const response = await this.apiService.sendChatbotMessage(textToSend, history);
      
      if (response.success && response.data?.response) {
        this.messages.update(prev => [...prev, { role: 'model', text: response.data.response }]);
      } else {
        this.messages.update(prev => [
          ...prev, 
          { 
            role: 'model', 
            text: "Oops! I encountered an error while formulating my answer. Feel free to contact Sahaduddin directly via WhatsApp (+91 8587993678) or Email (ibnp786ansari@gmail.com)! 🚀" 
          }
        ]);
      }
    } catch (err) {
      this.messages.update(prev => [
        ...prev, 
        { 
          role: 'model', 
          text: "Oops! Network error connecting to my core processor. Please message Sahaduddin directly!" 
        }
      ]);
    } finally {
      this.isTyping.set(false);
      this.shouldScroll = true;
    }
  }

  selectQuickAction(text: string): void {
    this.sendMessage(text);
  }

  private scrollToBottom(): void {
    try {
      if (this.scrollContainer) {
        const element = this.scrollContainer.nativeElement;
        element.scrollTo({
          top: element.scrollHeight,
          behavior: 'smooth'
        });
      }
    } catch (err) {
      console.warn('Scroll to bottom failed:', err);
    }
  }

  // Simple formatter to convert markdown bold/bullet indicators in responses into neat inline HTML
  formatMessage(text: string): string {
    let formatted = text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br/>')
      .replace(/•\s*(.*?)(<br\/>|$)/g, '<li class="ml-4 list-disc">$1</li>');
      
    return formatted;
  }
}
