import { jest } from '@jest/globals';
import {
  HardDeletePostCommand,
  HardDeletePostUseCase,
} from './hard-delete-post.usecase.js';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';

describe('HardDeletePostUseCase', () => {
  let useCase: HardDeletePostUseCase;
  let postsRepository: {
    findById: jest.Mock<any>;
    markForDeletion: jest.Mock<any>;
  };
  let pubSub: {
    publish: jest.Mock<any>;
  };

  beforeEach(() => {
    postsRepository = {
      findById: jest.fn(),
      markForDeletion: jest.fn(),
    };
    pubSub = {
      publish: jest.fn(),
    };
    useCase = new HardDeletePostUseCase(
      postsRepository as any,
      pubSub as any,
    );
  });

  it('should throw notFound when post does not exist', async () => {
    postsRepository.findById.mockResolvedValue(null);

    await expect(
      useCase.execute(new HardDeletePostCommand('post-1', 1)),
    ).rejects.toMatchObject({
      statusCode: 404,
      errorStatus: ErrorStatus.POST_NOT_FOUND,
    });
    expect(postsRepository.markForDeletion).not.toHaveBeenCalled();
  });

  it('should throw forbidden when non-owner user deletes post', async () => {
    postsRepository.findById.mockResolvedValue({ id: 'post-1', userId: 2 });

    await expect(
      useCase.execute(new HardDeletePostCommand('post-1', 1)),
    ).rejects.toMatchObject({
      statusCode: 403,
      errorStatus: ErrorStatus.POST_ACCESS_FORBIDDEN,
    });
    expect(postsRepository.markForDeletion).not.toHaveBeenCalled();
  });

  it('should allow owner to hard-delete post', async () => {
    postsRepository.findById.mockResolvedValue({ id: 'post-1', userId: 1 });

    await useCase.execute(new HardDeletePostCommand('post-1', 1));

    expect(postsRepository.markForDeletion).toHaveBeenCalledWith(
      'post-1',
      expect.any(Date),
    );
    expect(pubSub.publish).toHaveBeenCalled();
  });

  it('should allow admin to hard-delete any post without matching userId', async () => {
    postsRepository.findById.mockResolvedValue({ id: 'post-1', userId: 2 });

    await useCase.execute(new HardDeletePostCommand('post-1', undefined, true));

    expect(postsRepository.markForDeletion).toHaveBeenCalledWith(
      'post-1',
      expect.any(Date),
    );
    expect(pubSub.publish).toHaveBeenCalled();
  });
});
