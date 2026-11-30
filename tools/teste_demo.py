"""Teste de fumaça do modo demonstração: navega pelas telas e junta erros do console."""
import subprocess, sys, time, os
from playwright.sync_api import sync_playwright

RAIZ = os.path.join(os.path.dirname(__file__), '..', 'public')
SAIDA = sys.argv[1] if len(sys.argv) > 1 else '/tmp/shots'
os.makedirs(SAIDA, exist_ok=True)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '-d', RAIZ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
erros = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=1)
        pg.on('console', lambda m: m.type in ('error', 'warning') and erros.append(f'[{m.type}] {m.text}'))
        pg.on('pageerror', lambda ex: erros.append(f'[pageerror] {ex}'))
        shot = lambda n: pg.screenshot(path=f'{SAIDA}/{n}.png', full_page=True)

        pg.goto('http://localhost:8765/')
        pg.wait_for_selector('[data-cod]'); shot('01-entrada')
        pg.fill('[data-cod]', 'cent-joga'); pg.click('[data-continuar]')
        pg.click('[data-ir-email]'); shot('01b-criar-conta')
        pg.fill('[data-nome]', 'Marcos'); pg.fill('[data-email]', 'marcos@exemplo.com'); pg.fill('[data-senha]', '123456')
        pg.click('[data-email-ok]')
        pg.wait_for_selector('text=Você vai?', timeout=5000)
        pg.goto('http://localhost:8765/#/perfil'); pg.wait_for_selector('text=Meu perfil'); shot('02-perfil')
        # O usuário demo (Marcos) já existe no elenco: entrar recria como jogador
        pg.fill('input[name=numero]', '2'); pg.select_option('select[name=posicao]', 'DEF'); pg.click('button[type=submit]')
        pg.goto('http://localhost:8765/#/inicio'); pg.wait_for_selector('text=Você vai?'); shot('03-inicio')
        pg.click('[data-resp=vou]'); time.sleep(.3); shot('04-confirmado')
        pg.click('a[href="#/jogos"]'); time.sleep(.3); shot('05-jogos')
        pg.click('text=Centenário 3 x 1 União'); time.sleep(.3); shot('06-detalhe')
        pg.click('a[href^="#/craque/"]'); time.sleep(.5); shot('07-craque')
        pg.click('[data-voto="m11"]'); pg.click('[data-votar]'); time.sleep(.4); shot('08-votou')
        pg.goto('http://localhost:8765/#/galeria'); time.sleep(.4); shot('09-galeria')
        pg.click('[data-abrir]'); time.sleep(.2)
        pg.set_input_files('[data-arquivos]', [os.path.join(RAIZ, 'demo', 'time.jpg')]); time.sleep(.3); shot('10-envio')
        pg.click('[data-enviar]'); time.sleep(2.5); shot('11-enviado')
        pg.click('.miniatura'); time.sleep(.4); shot('12-visualizador')
        pg.goto('http://localhost:8765/#/elenco'); time.sleep(.3); shot('13-elenco')
        pg.goto('http://localhost:8765/#/escalacao'); time.sleep(.3); shot('14-escalacao')
        pg.goto('http://localhost:8765/#/ranking'); time.sleep(.3); shot('15-ranking')
        # Técnico
        pg.goto('http://localhost:8765/#/inicio'); time.sleep(.3)
        pg.click('[data-demo-papel]'); time.sleep(.5); shot('16-inicio-tecnico')
        pg.goto('http://localhost:8765/#/admin/jogo/novo'); time.sleep(.3)
        pg.fill('input[name=adversario]', 'Fluminense da Vila'); pg.click('button[type=submit]'); time.sleep(.5); shot('17-jogo-novo')
        pg.goto('http://localhost:8765/#/admin/escalacao/j5'); time.sleep(.3); shot('18-montar')
        pg.click('[data-slot="9"]'); pg.click('[data-jog="m17"]'); time.sleep(.2)
        pg.click('[data-salvar="1"]'); time.sleep(.4); shot('19-escalacao-publicada')
        pg.goto('http://localhost:8765/#/admin/resultado/j4'); time.sleep(.3); shot('20-resultado')
        pg.click('[data-gol=nosso]'); time.sleep(.2); shot('21-resultado-gol')
        pg.goto('http://localhost:8765/#/admin/convites'); time.sleep(.4); shot('22-convites')
        pg.goto('http://localhost:8765/#/admin/membros'); time.sleep(.3); shot('23-membros')
        pg.goto('http://localhost:8765/#/jogo/j4'); time.sleep(.3)
        pg.click('[data-card]'); pg.wait_for_selector('[data-veu-card] img'); shot('24-card-post')
        with pg.expect_download(timeout=8000) as d:
            pg.click('[data-baixar]')
        d.value.save_as(f'{SAIDA}/card-post.jpg')
        pg.click('[data-formato=story]'); time.sleep(.6); pg.wait_for_selector('[data-veu-card] img'); shot('25-card-story')
        with pg.expect_download(timeout=8000) as d:
            pg.click('[data-baixar]')
        d.value.save_as(f'{SAIDA}/card-story.jpg')
        # sair e entrar de novo com e-mail
        pg.goto('http://localhost:8765/#/perfil'); time.sleep(.3); pg.click('[data-sair]'); time.sleep(.3)
        pg.click('[data-ja]'); pg.click('[data-ir-email]'); shot('26-entrar-email')
        pg.fill('[data-email]', 'x'); pg.fill('[data-senha]', '1'); pg.click('[data-email-ok]'); time.sleep(.4); shot('27-erro-email')
        b.close()
finally:
    srv.terminate()
print('\n'.join(erros) or 'SEM ERROS NO CONSOLE')
