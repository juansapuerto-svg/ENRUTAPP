import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { GpsCoordinate } from '../../database/entities/gps-coordinate.entity';

@WebSocketGateway({
  namespace: '/tracking',
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
})
export class TrackingGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(TrackingGateway.name);

  afterInit() {
    this.logger.log('WebSocket Gateway /tracking inicializado.');
  }

  handleConnection(client: Socket) {
    this.logger.debug(`Cliente conectado: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.debug(`Cliente desconectado: ${client.id}`);
  }

  @SubscribeMessage('join:trip')
  handleJoinTrip(
    @ConnectedSocket() client: Socket,
    @MessageBody() tripId: string,
  ) {
    client.join(`trip:${tripId}`);
    this.logger.debug(`Cliente ${client.id} unido al room trip:${tripId}`);
    client.emit('joined:trip', { tripId, message: `Conectado al seguimiento del viaje ${tripId}` });
  }

  @SubscribeMessage('leave:trip')
  handleLeaveTrip(
    @ConnectedSocket() client: Socket,
    @MessageBody() tripId: string,
  ) {
    client.leave(`trip:${tripId}`);
    this.logger.debug(`Cliente ${client.id} salió del room trip:${tripId}`);
  }

  emitLocation(tripId: string, coordinate: GpsCoordinate): void {
    this.server.to(`trip:${tripId}`).emit('location:updated', coordinate);
  }
}
