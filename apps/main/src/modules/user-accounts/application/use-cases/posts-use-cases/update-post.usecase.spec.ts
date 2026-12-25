import { jest } from '@jest/globals';
import {
  UpdatePostCommand,
  UpdatePostUseCase,
} from './update-post.usecase.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';

describe('UpdatePostUseCase', () => {
  let useCase: UpdatePostUseCase;
  let postsRepository: {
    findById: jest.Mock<any>;
    updateDescription: jest.Mock<any>;
  };
  let pubSub: {
    publish: jest.Mock<any>;
  };

  beforeEach(() => {
    postsRepository = {
      findById: jest.fn(),
      updateDescription: jest.fn(),
    };
    pubSub = {
      publish: jest.fn(),
    };
    useCase = new UpdatePostUseCase(postsRepository as any, pubSub as any);
  });

  it('should throw notFound when post does not exist', async () => {
    postsRepository.findById.mockResolvedValue(null);

    await expect(
      useCase.execute(new UpdatePostCommand('post-1', 1, 'new desc')),
    ).rejects.toMatchObject({
      statusCode: 404,
      errorStatus: ErrorStatus.POST_NOT_FOUND,
    });
    expect(postsRepository.updateDescription).not.toHaveBeenCalled();
  });

  it('should throw forbidden when non-owner user updates post', async () => {
    postsRepository.findById.mockResolvedValue({ id: 'post-1', userId: 2 });

    await expect(
      useCase.execute(new UpdatePostCommand('post-1', 1, 'new desc')),
    ).rejects.toMatchObject({
      statusCode: 403,
      errorStatus: ErrorStatus.POST_ACCESS_FORBIDDEN,
    });
    expect(postsRepository.updateDescription).not.toHaveBeenCalled();
  });

  it('should allow owner to update post', async () => {
    postsRepository.findById.mockResolvedValue({ id: 'post-1', userId: 1 });

    await useCase.execute(new UpdatePostCommand('post-1', 1, 'new desc'));

    expect(postsRepository.updateDescription).toHaveBeenCalledWith(
      'post-1',
      'new desc',
    );
    expect(pubSub.publish).toHaveBeenCalled();
  });

  it('should allow admin to update any post without matching userId', async () => {
    postsRepository.findById.mockResolvedValue({ id: 'post-1', userId: 2 });

    await useCase.execute(
      new UpdatePostCommand('post-1', undefined, 'admin desc', true),
    );

    expect(postsRepository.updateDescription).toHaveBeenCalledWith(
      'post-1',
      'admin desc',
    );
    expect(pubSub.publish).toHaveBeenCalled();
  });
});
