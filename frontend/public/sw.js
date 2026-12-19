self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientes) => {
      const abierta = clientes.find((cliente) => 'focus' in cliente)
      if (abierta) return abierta.focus()
      return self.clients.openWindow('/')
    }),
  )
})
