import { Test, TestingModule } from '@nestjs/testing';

import { ClickhouseService } from '../../clickhouse/clickhouse.service.js';
import { ESortOrder } from '../types.js';

import type { TransactionListArgs } from './args/transaction-list.args.js';
import { TransactionService } from './transaction.service.js';

class MockClickhouseService {
  private queryCalls: any[][] = [];
  private queryResponses: any[] = [];
  private healthCheckResponse: boolean = true;

  setQueryResponses(responses: any[]) {
    this.queryResponses = responses;
  }

  setHealthCheckResponse(response: boolean) {
    this.healthCheckResponse = response;
  }

  async query<T>(_query: string, _params?: any): Promise<T[]> {
    this.queryCalls.push([_query, _params]);

    // Restituisci la prossima risposta nella sequenza, o array vuoto se non ci sono più risposte
    return this.queryResponses.shift() || [];
  }

  async healthCheck(): Promise<boolean> {
    return this.healthCheckResponse;
  }

  // Metodo di utilità per verificare le chiamate
  getQueryCalls() {
    return this.queryCalls;
  }

  clear() {
    this.queryCalls = [];
    this.queryResponses = [];
  }
}

describe('TransactionService', () => {
  let service: TransactionService;
  let mockClickhouse: MockClickhouseService;

  beforeEach(async () => {
    mockClickhouse = new MockClickhouseService();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionService,
        {
          provide: ClickhouseService,
          useValue: mockClickhouse,
        },
      ],
    }).compile();

    service = module.get<TransactionService>(TransactionService);
  });

  afterEach(() => {
    mockClickhouse.clear();
  });

  describe('findByAddress', () => {
    it('should return transactions for address', async () => {
      // Arrange
      const mockTransactions = [
        {
          blockNumber: 51614312,
          transactionIndex: 0,
          from: '0x995be1ca945174d5ba75410c1e658a41eb13a2fa',
          to: '0x9702230a8ea53601f5cd2dc00fdbc13d4df4a8c7',
          value: '1000000000000000000',
          gas: '21000',
          gasPrice: '25000000000',
          gasUsed: '21000',
          status: 1,
          timestamp: new Date('2024-10-10T19:47:59.000Z'),
        },
      ];

      // Imposta le risposte in sequenza: prima le transazioni, poi il count
      mockClickhouse.setQueryResponses([mockTransactions, [{ count: '1' }]]);

      const address = '0x995be1ca945174d5ba75410c1e658a41eb13a2fa';
      const args: TransactionListArgs = {
        limit: 10,
        offset: 0,
        order: ESortOrder.DESC,
      };

      // Act
      const result = await service.findByAddress(address, args);

      // Assert
      expect(result.items).toEqual(mockTransactions);
      expect(result.total).toBe(1);

      // Verifica che siano state fatte 2 chiamate
      const calls = mockClickhouse.getQueryCalls();
      expect(calls.length).toBe(2);
    });

    it('should handle empty result', async () => {
      // Arrange
      mockClickhouse.setQueryResponses([[], [{ count: '0' }]]);

      const address = '0xunknown';
      const args: TransactionListArgs = {
        limit: 10,
        offset: 0,
        order: ESortOrder.DESC,
      };

      // Act
      const result = await service.findByAddress(address, args);

      // Assert
      expect(result.items).toEqual([]);
      expect(result.total).toBe(0);
    });
  });

  describe('countByAddress', () => {
    it('should return count for address', async () => {
      // Arrange
      mockClickhouse.setQueryResponses([[{ count: '100' }]]);

      const address = '0xactive';

      // Act
      const result = await service.countByAddress(address);

      // Assert
      expect(result).toBe(100);
    });

    it('should return 0 when no count returned', async () => {
      // Arrange
      mockClickhouse.setQueryResponses([[]]);

      const address = '0xinactive';

      // Act
      const result = await service.countByAddress(address);

      // Assert
      expect(result).toBe(0);
    });
  });

  describe('countTotal', () => {
    it('should return total transaction count', async () => {
      // Arrange
      mockClickhouse.setQueryResponses([[{ count: '1000000' }]]);

      // Act
      const result = await service.countTotal();

      // Assert
      expect(result).toBe(1000000);
    });
  });

  describe('findByValue', () => {
    it('should return transactions ordered by value', async () => {
      // Arrange
      const mockTransactions = [
        {
          blockNumber: 51614312,
          transactionIndex: 0,
          from: '0x995be1ca945174d5ba75410c1e658a41eb13a2fa',
          to: '0x9702230a8ea53601f5cd2dc00fdbc13d4df4a8c7',
          value: '1000000000000000000',
          gas: '21000',
          gasPrice: '25000000000',
          gasUsed: '21000',
          status: 1,
          timestamp: new Date('2024-10-10T19:47:59.000Z'),
        },
      ];

      mockClickhouse.setQueryResponses([
        mockTransactions,
        [{ count: '500000' }],
      ]);

      const args: TransactionListArgs = {
        limit: 10,
        offset: 0,
        order: ESortOrder.DESC,
      };

      // Act
      const result = await service.findByValue(args);

      // Assert
      expect(result.items).toEqual(mockTransactions);
      expect(result.total).toBe(500000);
    });
  });

  describe('healthCheck', () => {
    it('should return health status', async () => {
      // Arrange
      mockClickhouse.setHealthCheckResponse(true);

      // Act
      const result = await service.healthCheck();

      // Assert
      expect(result).toBe(true);
    });

    it('should return false when health check fails', async () => {
      // Arrange
      mockClickhouse.setHealthCheckResponse(false);

      // Act
      const result = await service.healthCheck();

      // Assert
      expect(result).toBe(false);
    });
  });
});
