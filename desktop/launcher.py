# -*- coding: utf-8 -*-
"""美少女战士之豆豆打怪兽 · 桌面版启动器
使用系统自带 Edge WebView2 渲染，无需安装浏览器，低配置电脑流畅运行。
存档持久化保存在本机用户目录，与网页版互不干扰。
"""
import os
import sys
import webview


def resource_path(rel):
    base = getattr(sys, '_MEIPASS', os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, rel)


def main():
    html = resource_path(os.path.join('app', 'index.html'))
    url = 'file:///' + html.replace('\\', '/')
    save_dir = os.path.join(
        os.environ.get('APPDATA', os.path.expanduser('~')),
        'DoudouMonsterSave'
    )
    os.makedirs(save_dir, exist_ok=True)
    webview.create_window(
        '美少女战士之豆豆打怪兽',
        url=url,
        width=1280,
        height=820,
        min_size=(900, 600),
        background_color='#FAF6FF',
    )
    # private_mode=False 让 localStorage 存档在关闭后依然保留（storage_path 指定存档目录）
    webview.start(private_mode=False, storage_path=save_dir)


if __name__ == '__main__':
    main()
